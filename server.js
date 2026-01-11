const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const dotenv = require('dotenv');
const { initializeDatabase } = require('./src/database/db');
const { saveSensorData, getSensorData } = require('./src/database/models');
const { validateSensorData } = require('./src/utils/validator');
const logger = require('./src/utils/logger');
const mqttClient = require('./src/mqtt/mqttClient');

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 请求日志中间件
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// 首页 - 提供前端应用
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 提供静态文件（前端应用的CSS、JS等）
app.use(express.static('public'));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// HTTP API: 接收传感器数据
app.post('/api/sensor-data', async (req, res) => {
  try {
    const sensorData = req.body;

    // 数据验证
    const validationResult = validateSensorData(sensorData);
    if (!validationResult.isValid) {
      logger.warn('Invalid sensor data received', { errors: validationResult.errors, data: sensorData });
      return res.status(400).json({
        success: false,
        error: 'Invalid sensor data',
        errors: validationResult.errors
      });
    }

    // 如果timestamp未提供，使用当前时间
    if (!sensorData.timestamp) {
      sensorData.timestamp = new Date().toISOString();
    }

    // 保存到数据库
    const savedData = await saveSensorData(sensorData);
    
    logger.info('Sensor data saved successfully', { 
      deviceId: sensorData.deviceId,
      id: savedData.id 
    });

    res.status(201).json({
      success: true,
      message: 'Sensor data received and saved',
      data: {
        id: savedData.id,
        deviceId: savedData.deviceId,
        timestamp: savedData.timestamp
      }
    });

  } catch (error) {
    logger.error('Error processing sensor data', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

// HTTP API: 获取传感器数据
app.get('/api/sensor-data/:deviceId?', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    const data = await getSensorData(deviceId, limit, offset);

    res.json({
      success: true,
      count: data.length,
      data: data
    });

  } catch (error) {
    logger.error('Error fetching sensor data', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

// 错误处理中间件
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    message: `Route ${req.path} not found`
  });
});

// 初始化数据库并启动服务器
async function startServer() {
  try {
    // 初始化数据库
    await initializeDatabase();
    logger.info('Database initialized successfully');

    // 启动MQTT客户端（如果配置了）
    if (process.env.MQTT_BROKER_URL && process.env.MQTT_BROKER_URL !== 'mqtt://localhost:1883') {
      logger.info('Starting MQTT client...');
      mqttClient.start();
    } else {
      logger.info('MQTT client not configured, using HTTP API only');
    }

    // 启动HTTP服务器
    app.listen(PORT, () => {
      logger.info(`Server is running on port ${PORT}`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
      logger.info(`Sensor data API: http://localhost:${PORT}/api/sensor-data`);
      console.log('\n🚀 Smart Street Lamp Cloud Platform is running!');
      console.log(`📡 HTTP API endpoint: http://localhost:${PORT}/api/sensor-data`);
      console.log(`📊 Get data: http://localhost:${PORT}/api/sensor-data\n`);
    });

  } catch (error) {
    logger.error('Failed to start server', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  mqttClient.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  mqttClient.stop();
  process.exit(0);
});

// 启动服务器
startServer();
