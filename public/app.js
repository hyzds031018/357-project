// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';
const REFRESH_INTERVAL = 3000; // 3 seconds

// Global state
let temperatureChart = null;
let humidityChart = null;
let motionChart = null;
let lastTemperature = null;
let lastHumidity = null;
let timeRange = 100;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeCharts();
    loadData();
    setupEventListeners();
    
    // Auto-refresh data
    setInterval(loadData, REFRESH_INTERVAL);
});

// Setup event listeners
function setupEventListeners() {
    document.getElementById('refreshBtn').addEventListener('click', loadData);
    document.getElementById('refreshTableBtn').addEventListener('click', loadData);
    document.getElementById('timeRange').addEventListener('change', (e) => {
        timeRange = parseInt(e.target.value);
        loadData();
    });
}

// Initialize charts
function initializeCharts() {
    // Temperature & Humidity Chart
    const tempHumCtx = document.getElementById('temperatureHumidityChart').getContext('2d');
    temperatureChart = new Chart(tempHumCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Temperature (°C)',
                    data: [],
                    borderColor: 'rgb(239, 68, 68)',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y'
                },
                {
                    label: 'Humidity (%)',
                    data: [],
                    borderColor: 'rgb(37, 99, 235)',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                },
                tooltip: {
                    enabled: true
                }
            },
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: 'Time'
                    }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Temperature (°C)'
                    },
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Humidity (%)'
                    },
                    grid: {
                        drawOnChartArea: false,
                    },
                }
            }
        }
    });

    // Motion Detection Chart
    const motionCtx = document.getElementById('motionChart').getContext('2d');
    motionChart = new Chart(motionCtx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Motion Detected',
                data: [],
                backgroundColor: function(context) {
                    if (!context.parsed || context.parsed.y === undefined) {
                        return 'rgba(156, 163, 175, 0.3)';
                    }
                    const value = context.parsed.y;
                    return value === 1 ? 'rgba(245, 158, 11, 0.8)' : 'rgba(156, 163, 175, 0.3)';
                },
                borderColor: function(context) {
                    if (!context.parsed || context.parsed.y === undefined) {
                        return 'rgba(156, 163, 175, 0.5)';
                    }
                    const value = context.parsed.y;
                    return value === 1 ? 'rgba(245, 158, 11, 1)' : 'rgba(156, 163, 175, 0.5)';
                },
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            if (!context.parsed || context.parsed.y === undefined) {
                                return 'Motion: NO';
                            }
                            return context.parsed.y === 1 ? 'Motion: YES' : 'Motion: NO';
                        }
                    }
                }
            },
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: 'Time'
                    }
                },
                y: {
                    display: true,
                    title: {
                        display: true,
                        text: 'Motion Status'
                    },
                    min: 0,
                    max: 1,
                    ticks: {
                        stepSize: 1,
                        callback: function(value) {
                            return value === 1 ? 'YES' : 'NO';
                        }
                    }
                }
            }
        }
    });
}

// Load data from API
async function loadData() {
    try {
        updateStatus('connected', 'Connected');
        
        const response = await fetch(`${API_BASE_URL}/sensor-data?limit=${timeRange}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        console.log('API Response:', result); // Debug log
        console.log('result.success:', result.success);
        console.log('result.data:', result.data);
        console.log('result.data.length:', result.data ? result.data.length : 'N/A');
        
        if (result.success && result.data && result.data.length > 0) {
            const data = result.data.reverse(); // Reverse to show oldest to newest
            const latestData = data[data.length - 1];
            console.log('Latest data:', latestData);
            console.log('Latest temperature:', latestData.temperature);
            console.log('Latest humidity:', latestData.humidity);
            console.log('Latest motionDetected:', latestData.motionDetected);
            console.log('Latest ledStatus:', latestData.ledStatus);
            
            updateRealTimeCards(latestData);
            updateCharts(data);
            updateTable(data.slice(-10).reverse()); // Show last 10, newest first
            updateLastUpdate();
            updateStatus('connected', 'Connected');
        } else {
            console.log('No data available, result:', result);
            console.log('result.success:', result.success);
            console.log('result.data exists:', !!result.data);
            console.log('result.data.length:', result.data ? result.data.length : 'N/A');
            updateStatus('error', 'No data available - Start simulator or wait for data');
        }
    } catch (error) {
        console.error('Error loading data:', error);
        updateStatus('error', 'Connection error: ' + error.message);
    }
}

// Update real-time cards
function updateRealTimeCards(latestData) {
    // Temperature
    const tempElement = document.getElementById('temperatureValue');
    const tempTrend = document.getElementById('temperatureTrend');
    if (latestData.temperature !== null && latestData.temperature !== undefined) {
        tempElement.textContent = latestData.temperature.toFixed(1);
        
        if (lastTemperature !== null) {
            const diff = latestData.temperature - lastTemperature;
            const arrow = tempTrend.querySelector('.trend-arrow');
            const text = tempTrend.querySelector('.trend-text');
            
            if (Math.abs(diff) < 0.1) {
                arrow.textContent = '→';
                arrow.className = 'trend-arrow';
                text.textContent = 'Stable';
            } else if (diff > 0) {
                arrow.textContent = '↑';
                arrow.className = 'trend-arrow up';
                text.textContent = `+${diff.toFixed(1)}°C`;
            } else {
                arrow.textContent = '↓';
                arrow.className = 'trend-arrow down';
                text.textContent = `${diff.toFixed(1)}°C`;
            }
        }
        lastTemperature = latestData.temperature;
    }
    
    // Humidity
    const humElement = document.getElementById('humidityValue');
    const humTrend = document.getElementById('humidityTrend');
    if (latestData.humidity !== null && latestData.humidity !== undefined) {
        humElement.textContent = latestData.humidity.toFixed(1);
        
        if (lastHumidity !== null) {
            const diff = latestData.humidity - lastHumidity;
            const arrow = humTrend.querySelector('.trend-arrow');
            const text = humTrend.querySelector('.trend-text');
            
            if (Math.abs(diff) < 0.1) {
                arrow.textContent = '→';
                arrow.className = 'trend-arrow';
                text.textContent = 'Stable';
            } else if (diff > 0) {
                arrow.textContent = '↑';
                arrow.className = 'trend-arrow up';
                text.textContent = `+${diff.toFixed(1)}%`;
            } else {
                arrow.textContent = '↓';
                arrow.className = 'trend-arrow down';
                text.textContent = `${diff.toFixed(1)}%`;
            }
        }
        lastHumidity = latestData.humidity;
    }
    
    // Motion
    const motionElement = document.getElementById('motionValue');
    const motionStatus = document.getElementById('motionStatus');
    motionElement.textContent = latestData.motionDetected ? 'YES' : 'NO';
    motionElement.className = `status-badge ${latestData.motionDetected ? 'yes' : 'no'}`;
    motionStatus.textContent = latestData.motionDetected ? 'Active' : 'Inactive';
    
    // LED
    const ledElement = document.getElementById('ledValue');
    const ledStatus = document.getElementById('ledStatus');
    ledElement.textContent = latestData.ledStatus;
    ledElement.className = `status-badge ${latestData.ledStatus.toLowerCase()}`;
    ledStatus.textContent = latestData.ledStatus === 'ON' ? 'Illuminated' : 'Off';
}

// Update charts
function updateCharts(data) {
    const labels = data.map(d => {
        const date = new Date(d.timestamp);
        return date.toLocaleTimeString();
    });
    
    const temperatures = data.map(d => d.temperature);
    const humidities = data.map(d => d.humidity);
    const motions = data.map(d => d.motionDetected ? 1 : 0);
    
    // Update Temperature & Humidity Chart
    temperatureChart.data.labels = labels;
    temperatureChart.data.datasets[0].data = temperatures;
    temperatureChart.data.datasets[1].data = humidities;
    temperatureChart.update('none');
    
    // Update Motion Chart
    motionChart.data.labels = labels;
    motionChart.data.datasets[0].data = motions;
    motionChart.update('none');
}

// Update data table
function updateTable(data) {
    const tbody = document.getElementById('tableBody');
    tbody.innerHTML = '';
    
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No data available</td></tr>';
        return;
    }
    
    data.forEach(item => {
        const row = document.createElement('tr');
        const date = new Date(item.timestamp);
        
        row.innerHTML = `
            <td>${date.toLocaleString()}</td>
            <td>${item.temperature !== null ? item.temperature.toFixed(1) : '--'}</td>
            <td>${item.humidity !== null ? item.humidity.toFixed(1) : '--'}</td>
            <td><span class="status-badge ${item.motionDetected ? 'yes' : 'no'}">${item.motionDetected ? 'YES' : 'NO'}</span></td>
            <td><span class="status-badge ${item.ledStatus.toLowerCase()}">${item.ledStatus}</span></td>
            <td>${item.servoAngle !== null ? item.servoAngle : '--'}</td>
        `;
        tbody.appendChild(row);
    });
}

// Update status indicator
function updateStatus(status, text) {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    
    statusDot.className = 'status-dot ' + status;
    statusText.textContent = text;
}

// Update last update time
function updateLastUpdate() {
    const lastUpdateElement = document.getElementById('lastUpdate');
    const now = new Date();
    lastUpdateElement.textContent = `Last updated: ${now.toLocaleTimeString()}`;
}
