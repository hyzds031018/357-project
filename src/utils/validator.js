/**
 * 传感器数据验证工具
 */

// 验证传感器数据
function validateSensorData(data) {
  const errors = [];

  // 必需字段检查
  if (!data.deviceId || typeof data.deviceId !== 'string') {
    errors.push('deviceId is required and must be a string');
  }

  if (data.timestamp && typeof data.timestamp !== 'string') {
    errors.push('timestamp must be a string (ISO 8601 format)');
  }

  // 温度验证
  if (data.temperature !== undefined && data.temperature !== null) {
    if (typeof data.temperature !== 'number' || isNaN(data.temperature)) {
      errors.push('temperature must be a number');
    } else if (data.temperature < -40 || data.temperature > 80) {
      errors.push('temperature must be between -40 and 80 degrees Celsius');
    }
  }

  // 湿度验证
  if (data.humidity !== undefined && data.humidity !== null) {
    if (typeof data.humidity !== 'number' || isNaN(data.humidity)) {
      errors.push('humidity must be a number');
    } else if (data.humidity < 0 || data.humidity > 100) {
      errors.push('humidity must be between 0 and 100 percent');
    }
  }

  // 运动检测验证
  if (data.motionDetected === undefined || data.motionDetected === null) {
    errors.push('motionDetected is required and must be a boolean');
  } else if (typeof data.motionDetected !== 'boolean') {
    errors.push('motionDetected must be a boolean (true or false)');
  }

  // LED状态验证
  if (!data.ledStatus) {
    errors.push('ledStatus is required');
  } else if (typeof data.ledStatus !== 'string') {
    errors.push('ledStatus must be a string');
  } else if (data.ledStatus !== 'ON' && data.ledStatus !== 'OFF') {
    errors.push('ledStatus must be either "ON" or "OFF"');
  }

  // 舵机角度验证（可选）
  if (data.servoAngle !== undefined && data.servoAngle !== null) {
    if (typeof data.servoAngle !== 'number' || isNaN(data.servoAngle)) {
      errors.push('servoAngle must be a number');
    } else if (data.servoAngle < 0 || data.servoAngle > 180) {
      errors.push('servoAngle must be between 0 and 180 degrees');
    }
  }

  return {
    isValid: errors.length === 0,
    errors: errors
  };
}

// 验证时间戳格式（ISO 8601）
function validateTimestamp(timestamp) {
  if (!timestamp || typeof timestamp !== 'string') {
    return false;
  }

  // 简单的ISO 8601格式检查
  const iso8601Regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?(Z|[+-]\d{2}:\d{2})?$/;
  return iso8601Regex.test(timestamp);
}

module.exports = {
  validateSensorData,
  validateTimestamp
};
