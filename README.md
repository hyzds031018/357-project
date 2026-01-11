# Smart Street Lamp IoT System

A complete IoT system for smart street lighting that addresses urban challenges while contributing to UN Sustainable Development Goal (SDG) 11 - Sustainable Cities and Communities. This project demonstrates intelligent street lighting with automatic motion-activated control and environmental monitoring.

## 🌟 Features

- ✅ **Real-time Motion Detection** - Automatic LED activation when motion is detected
- ✅ **Environmental Monitoring** - Temperature and humidity sensing using DHT11
- ✅ **Cloud Data Storage** - SQLite database for historical data
- ✅ **RESTful API** - HTTP API for data transmission and retrieval
- ✅ **Real-time Dashboard** - Interactive web application with charts and graphs
- ✅ **MQTT Support** - Optional MQTT protocol for IoT communication
- ✅ **Data Visualization** - Real-time and historical data visualization using Chart.js

## 🏗️ System Architecture

```
Edge Layer (Sensors) → Network Layer (WiFi/HTTP) → Cloud Layer (Node.js) → Frontend (Web Dashboard)
```

### Components

- **Hardware:** Maker Feather AIoT S3 (ESP32-S3), DHT11, PIR Sensor, LED
- **Backend:** Node.js + Express.js + SQLite
- **Frontend:** HTML5 + CSS3 + JavaScript + Chart.js
- **Protocols:** HTTP REST API, MQTT (optional)

## 🚀 Quick Start

### Prerequisites

- Node.js (v14.0.0 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd smart-street-lamp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   
   Create a `.env` file in the root directory:
   ```env
   PORT=3000
   NODE_ENV=development
   DB_PATH=./data/sensor_data.db
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Connect your hardware**
   
   Connect your Maker Feather AIoT S3 board with sensors and configure it to send data to:
   ```
   http://localhost:3000/api/sensor-data
   ```

6. **Access the dashboard**
   
   Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

## 📡 API Endpoints

### Health Check
```
GET /health
```

### Receive Sensor Data
```
POST /api/sensor-data
Content-Type: application/json
```

**Request Body:**
```json
{
  "deviceId": "lamp-001",
  "timestamp": "2025-01-15T10:30:45Z",
  "temperature": 28.5,
  "humidity": 65.2,
  "motionDetected": true,
  "ledStatus": "ON",
  "servoAngle": 90
}
```

### Get Sensor Data
```
GET /api/sensor-data
GET /api/sensor-data/:deviceId
```

**Query Parameters:**
- `limit`: Number of records to return (default: 100)
- `offset`: Offset for pagination (default: 0)

**Example:**
```
GET /api/sensor-data?limit=50&offset=0
GET /api/sensor-data/lamp-001?limit=100
```

## 📁 Project Structure

```
smart-street-lamp/
├── public/                 # Frontend application
│   ├── index.html         # Main HTML file
│   ├── style.css          # Stylesheet
│   └── app.js             # Frontend JavaScript
├── src/                   # Backend source code
│   ├── database/          # Database layer
│   │   ├── db.js         # Database connection
│   │   └── models.js     # Data models
│   ├── mqtt/             # MQTT client (optional)
│   │   └── mqttClient.js
│   └── utils/            # Utility functions
│       ├── logger.js     # Logging system
│       └── validator.js # Data validation
├── server.js             # Main server file
├── package.json          # Project dependencies
├── .env                  # Environment variables (create this)
└── README.md             # This file
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `PORT` | Server port | 3000 | No |
| `NODE_ENV` | Environment mode | development | No |
| `DB_PATH` | Database file path | ./data/sensor_data.db | No |
| `MQTT_BROKER_URL` | MQTT Broker URL | - | No (optional) |
| `MQTT_TOPIC` | MQTT topic | sensor/lamp/+/data | No |
| `MQTT_CLIENT_ID` | MQTT client ID | cloud-server-001 | No |

### Hardware Configuration

Configure your Maker Feather AIoT S3 to send data via HTTP POST to the API endpoint. The device should transmit sensor readings every 2-5 seconds.

## 📊 Data Format

Sensor data follows this JSON schema:

```json
{
  "deviceId": "string",
  "timestamp": "ISO 8601 datetime",
  "temperature": "number (Celsius)",
  "humidity": "number (percentage)",
  "motionDetected": "boolean",
  "ledStatus": "ON | OFF",
  "servoAngle": "number (0-180)"
}
```

See `sensor-data-schema.json` for complete schema definition.

## 🧪 Testing

### Using cURL

```bash
# Send test data
curl -X POST http://localhost:3000/api/sensor-data \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "lamp-001",
    "temperature": 28.5,
    "humidity": 65.2,
    "motionDetected": true,
    "ledStatus": "ON"
  }'

# Get data
curl http://localhost:3000/api/sensor-data

# Get data for specific device
curl http://localhost:3000/api/sensor-data/lamp-001
```

### Hardware Connection

Ensure your Maker Feather AIoT S3 is properly connected:
- DHT11 sensor for temperature and humidity
- PIR sensor for motion detection
- LED connected for street lamp indicator
- WiFi configured and connected to network

## 🎯 SDG 11 Impact

This project contributes to **SDG 11: Sustainable Cities and Communities** by:

- **Energy Efficiency:** Motion-activated lighting reduces energy consumption by 60-80%
- **Environmental Monitoring:** Real-time temperature and humidity data for urban planning
- **Public Safety:** Automatic lighting improves pedestrian safety
- **Smart Infrastructure:** IoT-enabled monitoring and data-driven decision making

## 📚 Dependencies

### Production Dependencies
- `express` - Web framework
- `sqlite3` - SQLite database
- `mqtt` - MQTT client
- `winston` - Logging
- `dotenv` - Environment variables
- `cors` - CORS support
- `body-parser` - Request parsing
- `axios` - HTTP client

### Development Dependencies
- `nodemon` - Auto-restart for development

## 🔐 Security Notes

For production deployment, consider:
- API authentication (JWT or API keys)
- HTTPS/SSL encryption
- Rate limiting
- Input sanitization
- CORS restrictions

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or change PORT in .env
```

### Database Issues
- Ensure `data/` directory has write permissions
- Delete `data/sensor_data.db` to reinitialize

### MQTT Connection Failed
- Verify MQTT Broker URL and port
- Check network connectivity
- Review firewall settings

## 📝 Scripts

- `npm start` - Start the server
- `npm run dev` - Start with auto-reload (nodemon)

## 📄 License

ISC

## 👥 Authors

[Add your name/group members here]

## 🙏 Acknowledgments

- Maker Feather AIoT S3 community
- Express.js and Node.js communities
- Chart.js for data visualization

---

**Course:** CPC357 - IoT Architecture & Smart Applications  
**Institution:** Universiti Sains Malaysia  
**Project:** Smart Street Lamp System (SDG 11)
