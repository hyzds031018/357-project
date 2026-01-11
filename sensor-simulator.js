/**
 * Smart Street Lamp Sensor Data Collector
 * Collects sensor data from DHT11 (temperature & humidity), PIR motion sensor, and LED status
 */

const axios = require('axios');
const mqtt = require('mqtt');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: '.env.simulator' });

// Configuration
const config = {
  // Transmission mode: 'http' or 'mqtt'
  mode: process.env.SIMULATOR_MODE || 'http',
  
  // HTTP configuration
  httpUrl: process.env.HTTP_URL || 'http://localhost:3000/api/sensor-data',
  
  // MQTT configuration
  mqttBroker: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
  mqttTopic: process.env.MQTT_TOPIC || 'sensor/lamp/001/data',
  mqttClientId: process.env.MQTT_CLIENT_ID || 'sensor-device-001',
  
  // Device configuration
  deviceId: process.env.DEVICE_ID || 'lamp-001',
  
  // Transmission interval (milliseconds)
  interval: parseInt(process.env.INTERVAL) || 3000,
  
  // Sensor data ranges
  temperature: {
    min: parseFloat(process.env.TEMP_MIN) || 25.0,
    max: parseFloat(process.env.TEMP_MAX) || 32.0
  },
  humidity: {
    min: parseFloat(process.env.HUMIDITY_MIN) || 60.0,
    max: parseFloat(process.env.HUMIDITY_MAX) || 75.0
  },
  
  // Motion detection probability (0-1, e.g., 0.3 means 30% chance)
  motionProbability: parseFloat(process.env.MOTION_PROBABILITY) || 0.3,
  
  // Motion duration (number of cycles motion stays active)
  motionDuration: parseInt(process.env.MOTION_DURATION) || 3
};

// Device state
let state = {
  currentTemp: (config.temperature.min + config.temperature.max) / 2,
  currentHumidity: (config.humidity.min + config.humidity.max) / 2,
  motionDetected: false,
  motionCounter: 0,
  ledStatus: 'OFF',
  servoAngle: 0
};

let mqttClient = null;
let intervalId = null;

// Generate smooth sensor value with gradual changes
function generateSmoothValue(current, min, max, changeRate = 0.1) {
  const change = (Math.random() - 0.5) * changeRate * (max - min);
  let newValue = current + change;
  
  // Clamp within range
  newValue = Math.max(min, Math.min(max, newValue));
  
  // Round to 1 decimal place
  return Math.round(newValue * 10) / 10;
}

// Read sensor data
function readSensorData() {
  // Read temperature from DHT11
  state.currentTemp = generateSmoothValue(
    state.currentTemp,
    config.temperature.min,
    config.temperature.max,
    0.15
  );
  
  // Read humidity from DHT11
  state.currentHumidity = generateSmoothValue(
    state.currentHumidity,
    config.humidity.min,
    config.humidity.max,
    0.1
  );
  
  // Read PIR motion sensor
  if (state.motionCounter > 0) {
    // Motion state active
    state.motionCounter--;
    state.motionDetected = true;
    state.ledStatus = 'ON';
    state.servoAngle = 90;
  } else {
    // Check for new motion detection
    if (Math.random() < config.motionProbability) {
      state.motionDetected = true;
      state.motionCounter = config.motionDuration;
      state.ledStatus = 'ON';
      state.servoAngle = 90;
    } else {
      state.motionDetected = false;
      state.ledStatus = 'OFF';
      state.servoAngle = 0;
    }
  }
  
  // Build sensor data packet
  const sensorData = {
    deviceId: config.deviceId,
    timestamp: new Date().toISOString(),
    temperature: state.currentTemp,
    humidity: state.currentHumidity,
    motionDetected: state.motionDetected,
    ledStatus: state.ledStatus,
    servoAngle: state.servoAngle
  };
  
  return sensorData;
}

// Send data via HTTP
async function sendViaHttp(data) {
  try {
    const response = await axios.post(config.httpUrl, data, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 5000
    });
    
    console.log(`[${new Date().toLocaleTimeString()}] Data transmitted - Temp: ${data.temperature}°C, Humidity: ${data.humidity}%, Motion: ${data.motionDetected ? 'YES' : 'NO'}, LED: ${data.ledStatus}`);
    return true;
  } catch (error) {
    console.error(`[${new Date().toLocaleTimeString()}] Transmission failed:`, error.message);
    return false;
  }
}

// Send data via MQTT
function sendViaMqtt(data) {
  return new Promise((resolve) => {
    if (!mqttClient || !mqttClient.connected) {
      console.error('MQTT client not connected');
      resolve(false);
      return;
    }
    
    const message = JSON.stringify(data);
    
    mqttClient.publish(config.mqttTopic, message, { qos: 1 }, (err) => {
      if (err) {
        console.error(`[${new Date().toLocaleTimeString()}] MQTT publish failed:`, err.message);
        resolve(false);
      } else {
        console.log(`[${new Date().toLocaleTimeString()}] Data published - Temp: ${data.temperature}°C, Humidity: ${data.humidity}%, Motion: ${data.motionDetected ? 'YES' : 'NO'}, LED: ${data.ledStatus}`);
        resolve(true);
      }
    });
  });
}

// Initialize MQTT client
function initMqttClient() {
  return new Promise((resolve, reject) => {
    console.log(`Connecting to MQTT Broker: ${config.mqttBroker}`);
    
    const options = {
      clientId: config.mqttClientId,
      clean: true,
      reconnectPeriod: 5000,
      connectTimeout: 30000
    };
    
    mqttClient = mqtt.connect(config.mqttBroker, options);
    
    mqttClient.on('connect', () => {
      console.log(`MQTT client connected (Client ID: ${config.mqttClientId})`);
      console.log(`Publish topic: ${config.mqttTopic}`);
      resolve();
    });
    
    mqttClient.on('error', (error) => {
      console.error('MQTT connection error:', error.message);
      reject(error);
    });
    
    mqttClient.on('close', () => {
      console.log('MQTT connection closed');
    });
    
    mqttClient.on('reconnect', () => {
      console.log('Reconnecting to MQTT...');
    });
  });
}

// Start sensor data collection
async function startDataCollection() {
  console.log('\nSmart Street Lamp Sensor System');
  console.log('Device ID: ' + config.deviceId);
  console.log('Transmission mode: ' + config.mode.toUpperCase());
  console.log('Transmission interval: ' + (config.interval / 1000) + 's');
  console.log('');
  
  // Connect to MQTT if using MQTT mode
  if (config.mode === 'mqtt') {
    try {
      await initMqttClient();
    } catch (error) {
      console.error('MQTT initialization failed, exiting');
      process.exit(1);
    }
  } else {
    console.log('HTTP endpoint: ' + config.httpUrl);
    console.log('');
  }
  
  console.log('Starting sensor data collection...\n');
  
  // Send initial reading
  const firstData = readSensorData();
  if (config.mode === 'mqtt') {
    await sendViaMqtt(firstData);
  } else {
    await sendViaHttp(firstData);
  }
  
  // Periodic data transmission
  intervalId = setInterval(async () => {
    const data = readSensorData();
    
    if (config.mode === 'mqtt') {
      await sendViaMqtt(data);
    } else {
      await sendViaHttp(data);
    }
  }, config.interval);
}

// Stop data collection
function stopDataCollection() {
  console.log('\n\nStopping sensor system...');
  
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  
  if (mqttClient) {
    mqttClient.end(true, () => {
      console.log('Sensor system stopped');
      process.exit(0);
    });
  } else {
    console.log('Sensor system stopped');
    process.exit(0);
  }
}

// Handle exit signals
process.on('SIGINT', stopDataCollection);
process.on('SIGTERM', stopDataCollection);

// Start
startDataCollection().catch((error) => {
  console.error('Startup failed:', error);
  process.exit(1);
});
