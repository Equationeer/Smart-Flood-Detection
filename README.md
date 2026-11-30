# Smart Flood Detection & Alert System — IoT Dashboard

[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen?style=for-the-badge&logo=vercel)](https://smart-flood-detection.vercel.app/)

A full-stack, responsive IoT monitoring dashboard built for the **Smart Flood Detection and Alert System** prototype (Arduino Nano + multiple sensors + configurable ThingSpeak/ThingsBoard cloud integration).

## Architecture

```text
Arduino Nano (Sensors) ──▶ ESP8266 (Wi-Fi) ──▶ ThingSpeak / ThingsBoard Cloud ──▶ Express API ──▶ React Dashboard
```

- **Frontend (`client/`)**: React.js (Vite), Tailwind CSS, Recharts, Lucide React, Axios, React Router.
- **Backend (`server/`)**: Node.js, Express, Axios, dotenv.
- **Data Integrity**: Supports **DEMO MODE** (clearly labelled sample telemetry) and **LIVE MODE** (ThingSpeak/ThingsBoard). Unavailable hardware sensors (e.g., DHT11) report `null` rather than fabricated values.

## Project Structure

```text
Smart Flood Detection/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/         # StatusBadge, SkeletonCard, ConfirmDialog, ToastContainer, EmptyState
│   │   │   └── layout/         # Sidebar, Header, Layout
│   │   ├── context/            # DashboardContext (state, polling, DEMO/LIVE mode, theme)
│   │   ├── pages/              # Overview, LiveMonitoring, FloodAnalytics, AlertManagement, DeviceManagement, SystemSettings
│   │   ├── services/           # Axios API client
│   │   └── utils/              # Reusable flood status logic & formatters
│   └── .env.example
├── server/                     # Node.js + Express backend
│   ├── src/
│   │   ├── data/               # Demo simulator & hardware inventory
│   │   ├── routes/             # REST API endpoints (/api/*)
│   │   ├── services/           # Configurable ThingSpeak / ThingsBoard client
│   │   ├── utils/              # Flood detection & threshold validation logic
│   │   └── index.js
│   └── .env.example
└── README.md
```

## Setup & Execution

### 1. Configure Environment Variables

Copy the example environment files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

To enable **LIVE MODE** with ThingSpeak, fill in `THINGSPEAK_CHANNEL_ID` and `THINGSPEAK_READ_API_KEY` inside `server/.env`.

### 2. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Run the Application

Start the Express backend (port `5000`) and Vite frontend (port `5173`) in two terminals:

```bash
# Terminal 1: Backend API
cd server
npm run dev

# Terminal 2: Frontend Dashboard
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

## Flood Detection Logic (Prototype)

Priority order: **DANGER > WARNING > NORMAL**.

- **DANGER** (Buzzer **ACTIVE**):
  - Water distance `<= 15 cm` (HC-SR04 mounted above water; smaller distance = higher water), **OR**
  - Potentiometer (simulated flow input) `>= 850`
- **WARNING** (Buzzer **SILENT**):
  - Water distance `<= 30 cm`, **OR**
  - Potentiometer `>= 650`, **OR**
  - HW-481 rain sensor detects wet conditions (`< 500` by default; polarity configurable in System Settings)
- **NORMAL** (Buzzer **SILENT**):
  - Water distance `> 30 cm`, potentiometer `< 650`, and rain sensor not wet.

> **Disclaimer**: Default thresholds are for prototype demonstration only and must be calibrated before any real-world deployment. The potentiometer is a simulated flow-related input, not an actual flow sensor.

## Backend API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server & cloud configuration health check |
| `GET` | `/api/cloud/status` | Cloud provider status & last sync timestamp |
| `GET` | `/api/sensors/latest?mode=DEMO\|LIVE` | Latest sensor reading & flood status |
| `GET` | `/api/sensors/history?range=15m\|1h\|24h\|7d&mode=DEMO\|LIVE` | Historical readings |
| `GET` | `/api/alerts` | Alert history (filterable) |
| `POST` | `/api/alerts/acknowledge` | Acknowledge one or more alerts |
| `GET` | `/api/devices/status` | Status of all 12 hardware components |
| `GET` | `/api/settings` | Current prototype thresholds |
| `PUT` | `/api/settings` | Validate & update thresholds (or reset defaults) |

## Hardware Integration Status & Next Steps

**Currently in Arduino Nano Sketch:**
- HC-SR04 Ultrasonic Sensor
- HW-481 Rain Sensor
- Potentiometer (simulated flow input)
- I2C LCD (address configuration pending)
- Buzzer (DANGER-only activation)

**Pending Hardware & Cloud Integration:**
1. **DHT11**: Wire and verify temperature/humidity readings, then map to ThingSpeak `field4` & `field5`.
2. **ESP8266**: Connect via SoftwareSerial/UART to Arduino Nano, configure Wi-Fi credentials, and POST sensor readings to ThingSpeak `https://api.thingspeak.com/update` (`field1`=waterDistance, `field2`=rainValue, `field3`=simulatedInput, `field4`=temperature, `field5`=humidity).
3. **SIM800L**: Wire with dedicated power supply and test AT commands for SMS alerts only on `DANGER` events.
4. **Status LEDs (Red, Yellow, Green)**: Wire to Arduino digital pins corresponding to `DANGER`, `WARNING`, and `NORMAL`.
5. Switch the dashboard top-bar toggle from **DEMO** to **LIVE** once ThingSpeak credentials are set in `server/.env`.
