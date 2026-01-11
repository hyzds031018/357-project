const { getDatabase } = require('./db');
const logger = require('../utils/logger');

// 保存传感器数据
function saveSensorData(data) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    
    const {
      deviceId,
      timestamp,
      temperature,
      humidity,
      motionDetected,
      ledStatus,
      servoAngle
    } = data;

    db.run(`
      INSERT INTO sensor_data (
        deviceId, timestamp, temperature, humidity, 
        motionDetected, ledStatus, servoAngle
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      deviceId,
      timestamp,
      temperature !== undefined ? temperature : null,
      humidity !== undefined ? humidity : null,
      motionDetected ? 1 : 0,
      ledStatus || 'OFF',
      servoAngle !== undefined ? servoAngle : null
    ], function(err) {
      if (err) {
        logger.error('Error saving sensor data', { error: err.message, data });
        reject(err);
        return;
      }

      const savedData = {
        id: this.lastID,
        deviceId,
        timestamp,
        temperature,
        humidity,
        motionDetected,
        ledStatus,
        servoAngle
      };

      resolve(savedData);
    });
  });
}

// 获取传感器数据
function getSensorData(deviceId = null, limit = 100, offset = 0) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    
    let query = 'SELECT * FROM sensor_data';
    const params = [];

    if (deviceId) {
      query += ' WHERE deviceId = ?';
      params.push(deviceId);
    }

    query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    db.all(query, params, (err, rows) => {
      if (err) {
        logger.error('Error fetching sensor data', { error: err.message });
        reject(err);
        return;
      }

      // 转换数据格式（将motionDetected从INTEGER转为Boolean）
      const data = rows.map(row => ({
        id: row.id,
        deviceId: row.deviceId,
        timestamp: row.timestamp,
        temperature: row.temperature,
        humidity: row.humidity,
        motionDetected: row.motionDetected === 1,
        ledStatus: row.ledStatus,
        servoAngle: row.servoAngle,
        createdAt: row.created_at
      }));

      resolve(data);
    });
  });
}

// 获取最新数据
function getLatestData(deviceId = null) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    
    let query = 'SELECT * FROM sensor_data';
    const params = [];

    if (deviceId) {
      query += ' WHERE deviceId = ?';
      params.push(deviceId);
    }

    query += ' ORDER BY timestamp DESC LIMIT 1';

    db.get(query, params, (err, row) => {
      if (err) {
        logger.error('Error fetching latest sensor data', { error: err.message });
        reject(err);
        return;
      }

      if (!row) {
        resolve(null);
        return;
      }

      const data = {
        id: row.id,
        deviceId: row.deviceId,
        timestamp: row.timestamp,
        temperature: row.temperature,
        humidity: row.humidity,
        motionDetected: row.motionDetected === 1,
        ledStatus: row.ledStatus,
        servoAngle: row.servoAngle,
        createdAt: row.created_at
      };

      resolve(data);
    });
  });
}

// 获取统计数据
function getStatistics(deviceId = null) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    
    let query = `
      SELECT 
        COUNT(*) as totalRecords,
        MIN(temperature) as minTemp,
        MAX(temperature) as maxTemp,
        AVG(temperature) as avgTemp,
        MIN(humidity) as minHumidity,
        MAX(humidity) as maxHumidity,
        AVG(humidity) as avgHumidity
      FROM sensor_data
    `;
    const params = [];

    if (deviceId) {
      query += ' WHERE deviceId = ?';
      params.push(deviceId);
    }

    db.get(query, params, (err, row) => {
      if (err) {
        logger.error('Error fetching statistics', { error: err.message });
        reject(err);
        return;
      }

      resolve({
        totalRecords: row.totalRecords,
        temperature: {
          min: row.minTemp,
          max: row.maxTemp,
          avg: row.avgTemp ? parseFloat(row.avgTemp.toFixed(2)) : null
        },
        humidity: {
          min: row.minHumidity,
          max: row.maxHumidity,
          avg: row.avgHumidity ? parseFloat(row.avgHumidity.toFixed(2)) : null
        }
      });
    });
  });
}

module.exports = {
  saveSensorData,
  getSensorData,
  getLatestData,
  getStatistics
};
