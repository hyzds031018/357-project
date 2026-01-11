const mqtt = require('mqtt');
const logger = require('../utils/logger');
const { saveSensorData } = require('../database/models');
const { validateSensorData } = require('../utils/validator');

let client = null;
let isConnected = false;

// 启动MQTT客户端
function start() {
  const brokerUrl = process.env.MQTT_BROKER_URL;
  const topic = process.env.MQTT_TOPIC || 'sensor/lamp/+/data';
  const clientId = process.env.MQTT_CLIENT_ID || `cloud-server-${Date.now()}`;

  if (!brokerUrl || brokerUrl === 'mqtt://localhost:1883') {
    logger.warn('MQTT broker URL not configured or using default localhost');
    return;
  }

  const options = {
    clientId: clientId,
    clean: true,
    reconnectPeriod: 5000,
    connectTimeout: 30000,
    keepalive: 60
  };

  logger.info('Connecting to MQTT broker', { brokerUrl, topic, clientId });

  try {
    client = mqtt.connect(brokerUrl, options);

    client.on('connect', () => {
      isConnected = true;
      logger.info('MQTT client connected successfully');

      // 订阅主题（使用通配符+）
      client.subscribe(topic, { qos: 1 }, (err) => {
        if (err) {
          logger.error('Error subscribing to MQTT topic', { error: err.message, topic });
        } else {
          logger.info('Subscribed to MQTT topic', { topic });
        }
      });
    });

    client.on('message', async (topic, message) => {
      try {
        logger.debug('MQTT message received', { topic, messageLength: message.length });

        // 解析JSON消息
        const sensorData = JSON.parse(message.toString());

        // 数据验证
        const validationResult = validateSensorData(sensorData);
        if (!validationResult.isValid) {
          logger.warn('Invalid sensor data received via MQTT', { 
            errors: validationResult.errors, 
            data: sensorData 
          });
          return;
        }

        // 如果没有timestamp，使用当前时间
        if (!sensorData.timestamp) {
          sensorData.timestamp = new Date().toISOString();
        }

        // 保存到数据库
        const savedData = await saveSensorData(sensorData);
        logger.info('Sensor data saved via MQTT', { 
          deviceId: sensorData.deviceId,
          id: savedData.id 
        });

      } catch (error) {
        logger.error('Error processing MQTT message', { 
          error: error.message, 
          topic,
          stack: error.stack 
        });
      }
    });

    client.on('error', (error) => {
      logger.error('MQTT client error', { error: error.message });
      isConnected = false;
    });

    client.on('close', () => {
      logger.warn('MQTT client connection closed');
      isConnected = false;
    });

    client.on('reconnect', () => {
      logger.info('MQTT client reconnecting...');
    });

    client.on('offline', () => {
      logger.warn('MQTT client offline');
      isConnected = false;
    });

  } catch (error) {
    logger.error('Error starting MQTT client', { error: error.message, stack: error.stack });
  }
}

// 停止MQTT客户端
function stop() {
  if (client) {
    logger.info('Stopping MQTT client...');
    client.end(true, () => {
      logger.info('MQTT client stopped');
    });
    isConnected = false;
  }
}

// 获取连接状态
function isMQTTConnected() {
  return isConnected && client && client.connected;
}

module.exports = {
  start,
  stop,
  isMQTTConnected
};
