const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

// 数据库文件路径
const DB_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DB_DIR, 'sensor_data.db');

// 确保data目录存在
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

let db = null;

// 初始化数据库
function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        logger.error('Error opening database', { error: err.message });
        reject(err);
        return;
      }
      
      logger.info('Database connection established', { path: DB_PATH });

      // 创建传感器数据表
      db.run(`
        CREATE TABLE IF NOT EXISTS sensor_data (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          deviceId TEXT NOT NULL,
          timestamp TEXT NOT NULL,
          temperature REAL,
          humidity REAL,
          motionDetected INTEGER NOT NULL,
          ledStatus TEXT NOT NULL,
          servoAngle INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          logger.error('Error creating sensor_data table', { error: err.message });
          reject(err);
          return;
        }

        // 创建索引以提高查询性能
        db.run(`
          CREATE INDEX IF NOT EXISTS idx_deviceId ON sensor_data(deviceId)
        `, (err) => {
          if (err) {
            logger.warn('Error creating index', { error: err.message });
          }
        });

        db.run(`
          CREATE INDEX IF NOT EXISTS idx_timestamp ON sensor_data(timestamp)
        `, (err) => {
          if (err) {
            logger.warn('Error creating index', { error: err.message });
          }
        });

        logger.info('Database tables and indexes created successfully');
        resolve();
      });
    });
  });
}

// 获取数据库实例
function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

// 关闭数据库连接
function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) {
          logger.error('Error closing database', { error: err.message });
          reject(err);
          return;
        }
        logger.info('Database connection closed');
        db = null;
        resolve();
      });
    } else {
      resolve();
    }
  });
}

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase
};
