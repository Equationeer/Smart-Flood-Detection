const { DEFAULT_THRESHOLDS, calculateFloodStatus } = require('../utils/floodLogic');

let currentThresholds = { ...DEFAULT_THRESHOLDS };

// Demo cycle index so each poll in DEMO mode shows realistic progression
let demoTick = 0;
let demoOverride = null; // null = auto cycle, or { waterDistance, rainValue, simulatedInput }

const DEMO_PRESETS = {
  AUTO: null,
  NORMAL: { waterDistance: 46, rainValue: 780, simulatedInput: 280 },
  WARNING: { waterDistance: 24, rainValue: 410, simulatedInput: 690 },
  DANGER: { waterDistance: 11, rainValue: 310, simulatedInput: 895 },
};

function setDemoOverride(presetOrCustom) {
  if (!presetOrCustom || presetOrCustom === 'AUTO') {
    demoOverride = null;
    return { mode: 'AUTO' };
  }
  if (typeof presetOrCustom === 'string' && DEMO_PRESETS[presetOrCustom.toUpperCase()]) {
    demoOverride = { ...DEMO_PRESETS[presetOrCustom.toUpperCase()] };
    return { mode: presetOrCustom.toUpperCase(), sample: demoOverride };
  }
  if (typeof presetOrCustom === 'object') {
    demoOverride = {
      waterDistance: Number(presetOrCustom.waterDistance ?? 40),
      rainValue: Number(presetOrCustom.rainValue ?? 700),
      simulatedInput: Number(presetOrCustom.simulatedInput ?? 300),
    };
    return { mode: 'CUSTOM', sample: demoOverride };
  }
  return { mode: 'AUTO' };
}

const DEMO_SCENARIOS = [
  // Normal baseline
  { waterDistance: 46, rainValue: 780, simulatedInput: 310 },
  { waterDistance: 44, rainValue: 740, simulatedInput: 350 },
  { waterDistance: 38, rainValue: 610, simulatedInput: 480 },
  // Warning (rain wet + water approaching)
  { waterDistance: 28, rainValue: 430, simulatedInput: 610 },
  { waterDistance: 25, rainValue: 410, simulatedInput: 690 },
  // Danger (high water + high simulated flow)
  { waterDistance: 14, rainValue: 360, simulatedInput: 870 },
  // Receding back to Warning then Normal
  { waterDistance: 22, rainValue: 470, simulatedInput: 710 },
  { waterDistance: 35, rainValue: 690, simulatedInput: 490 },
];

function getLatestDemoReading() {
  let sample;
  if (demoOverride) {
    sample = demoOverride;
  } else {
    sample = DEMO_SCENARIOS[demoTick % DEMO_SCENARIOS.length];
    demoTick += 1;
  }

  const { floodStatus, buzzerActive, reasons } = calculateFloodStatus(sample, currentThresholds);

  return {
    waterDistance: sample.waterDistance,
    rainValue: sample.rainValue,
    simulatedInput: sample.simulatedInput,
    temperature: null, // DHT11 not yet integrated in Arduino sketch
    humidity: null,    // DHT11 not yet integrated in Arduino sketch
    floodStatus,
    buzzerActive,
    statusReasons: reasons,
    timestamp: new Date().toISOString(),
    dataSource: 'DEMO',
  };
}

function generateDemoHistory(range = '24h') {
  const now = Date.now();
  const config = {
    '15m': { points: 15, stepMs: 60 * 1000 },
    '1h': { points: 30, stepMs: 2 * 60 * 1000 },
    '24h': { points: 48, stepMs: 30 * 60 * 1000 },
    '7d': { points: 84, stepMs: 2 * 60 * 60 * 1000 },
  }[range] || { points: 48, stepMs: 30 * 60 * 1000 };

  const history = [];
  for (let i = config.points - 1; i >= 0; i--) {
    const ts = new Date(now - i * config.stepMs);
    const phase = (config.points - 1 - i) / Math.max(1, config.points - 1);

    // Create a smooth realistic wave with a storm/flood peak around 65% through the window
    const stormFactor = Math.exp(-Math.pow((phase - 0.65) * 4.5, 2));
    const minorWave = Math.sin(phase * Math.PI * 5) * 0.15;

    const waterDistance = Math.round(
      Math.max(9, Math.min(62, 52 - stormFactor * 39 + minorWave * 10))
    );
    const rainValue = Math.round(
      Math.max(250, Math.min(920, 820 - stormFactor * 480 + minorWave * 60))
    );
    const simulatedInput = Math.round(
      Math.max(180, Math.min(960, 290 + stormFactor * 610 - minorWave * 70))
    );

    const { floodStatus, buzzerActive, reasons } = calculateFloodStatus(
      { waterDistance, rainValue, simulatedInput },
      currentThresholds
    );

    history.push({
      waterDistance,
      rainValue,
      simulatedInput,
      temperature: null, // DHT11 testing status not confirmed
      humidity: null,    // DHT11 testing status not confirmed
      floodStatus,
      buzzerActive,
      statusReasons: reasons,
      timestamp: ts.toISOString(),
      dataSource: 'DEMO',
    });
  }

  return history;
}

// Initial demo alert log
const nowMs = Date.now();
let demoAlerts = [
  {
    id: 'ALT-1006',
    severity: 'DANGER',
    sensor: 'HC-SR04 Ultrasonic',
    description: 'Sample demo event: Water distance dropped to 14 cm (<= 15 cm danger threshold). Buzzer activated.',
    timestamp: new Date(nowMs - 18 * 60 * 1000).toISOString(),
    acknowledged: false,
    buzzerTriggered: true,
    dataSource: 'DEMO',
  },
  {
    id: 'ALT-1005',
    severity: 'DANGER',
    sensor: 'Potentiometer (Simulated Flow)',
    description: 'Sample demo event: Simulated flow input reached 870 (>= 850 danger threshold). Buzzer activated.',
    timestamp: new Date(nowMs - 45 * 60 * 1000).toISOString(),
    acknowledged: false,
    buzzerTriggered: true,
    dataSource: 'DEMO',
  },
  {
    id: 'ALT-1004',
    severity: 'WARNING',
    sensor: 'HW-481 Rain Sensor',
    description: 'Sample demo event: Rain sensor reading 420 (< 500 wet threshold). Buzzer remained silent.',
    timestamp: new Date(nowMs - 2 * 60 * 60 * 1000).toISOString(),
    acknowledged: true,
    buzzerTriggered: false,
    dataSource: 'DEMO',
  },
  {
    id: 'ALT-1003',
    severity: 'WARNING',
    sensor: 'HC-SR04 Ultrasonic',
    description: 'Sample demo event: Water distance reached 28 cm (<= 30 cm warning threshold). Buzzer remained silent.',
    timestamp: new Date(nowMs - 3.5 * 60 * 60 * 1000).toISOString(),
    acknowledged: true,
    buzzerTriggered: false,
    dataSource: 'DEMO',
  },
  {
    id: 'ALT-1002',
    severity: 'NORMAL',
    sensor: 'System Monitor',
    description: 'Sample demo event: Water level receded to 42 cm. System returned to NORMAL status.',
    timestamp: new Date(nowMs - 6 * 60 * 60 * 1000).toISOString(),
    acknowledged: true,
    buzzerTriggered: false,
    dataSource: 'DEMO',
  },
  {
    id: 'ALT-1001',
    severity: 'WARNING',
    sensor: 'Potentiometer (Simulated Flow)',
    description: 'Sample demo event: Simulated flow input reached 690 (>= 650 warning threshold). Buzzer remained silent.',
    timestamp: new Date(nowMs - 11 * 60 * 60 * 1000).toISOString(),
    acknowledged: true,
    buzzerTriggered: false,
    dataSource: 'DEMO',
  },
];

// Hardware components & exact initial status descriptions per Section 3.E & Section 9
function getDeviceInventory() {
  const prototypeTime = new Date(nowMs - 12 * 60 * 1000).toISOString();

  return [
    {
      id: 'arduino-nano',
      name: 'Arduino Nano',
      type: 'Microcontroller',
      connectionStatus: 'PROTOTYPE_LOCAL',
      integrationStatus: 'In Current Sketch',
      lastCommunication: prototypeTime,
      description: 'Controller in hardware prototype.',
      inCurrentSketch: true,
    },
    {
      id: 'hc-sr04',
      name: 'HC-SR04',
      type: 'Ultrasonic Water-Level Sensor',
      connectionStatus: 'VERIFICATION_PENDING',
      integrationStatus: 'In Current Sketch (Verify)',
      lastCommunication: prototypeTime,
      description: 'Hardware available; individual integration status must be verified.',
      inCurrentSketch: true,
    },
    {
      id: 'hw-481',
      name: 'HW-481',
      type: 'Rain Detection Sensor',
      connectionStatus: 'VERIFICATION_PENDING',
      integrationStatus: 'In Current Sketch (Verify)',
      lastCommunication: prototypeTime,
      description: 'Hardware available; individual integration status must be verified.',
      inCurrentSketch: true,
    },
    {
      id: 'potentiometer',
      name: 'Potentiometer',
      type: 'Simulated Flow Input (Analog)',
      connectionStatus: 'VERIFICATION_PENDING',
      integrationStatus: 'In Current Sketch (Verify)',
      lastCommunication: prototypeTime,
      description: 'Hardware available; individual integration status must be verified.',
      inCurrentSketch: true,
    },
    {
      id: 'i2c-lcd',
      name: 'I2C LCD',
      type: '16x2 Character Display',
      connectionStatus: 'CONFIG_REQUIRED',
      integrationStatus: 'In Current Sketch (Address Needed)',
      lastCommunication: null,
      description: 'I2C device detected; address to be configured.',
      inCurrentSketch: true,
    },
    {
      id: 'buzzer',
      name: 'Buzzer',
      type: 'Active/Passive Alarm (DANGER only)',
      connectionStatus: 'VERIFICATION_PENDING',
      integrationStatus: 'In Current Sketch (Verify)',
      lastCommunication: prototypeTime,
      description: 'Hardware available; individual integration status must be verified.',
      inCurrentSketch: true,
    },
    {
      id: 'dht11',
      name: 'DHT11',
      type: 'Temperature & Humidity Sensor',
      connectionStatus: 'NOT_INTEGRATED',
      integrationStatus: 'Not Yet in Sketch',
      lastCommunication: null,
      description: 'Testing status not confirmed.',
      inCurrentSketch: false,
    },
    {
      id: 'red-led',
      name: 'Red LED',
      type: 'Danger Status Indicator',
      connectionStatus: 'NOT_INTEGRATED',
      integrationStatus: 'Not Yet in Sketch',
      lastCommunication: null,
      description: 'Hardware available; individual integration status must be verified.',
      inCurrentSketch: false,
    },
    {
      id: 'yellow-led',
      name: 'Yellow LED',
      type: 'Warning Status Indicator',
      connectionStatus: 'NOT_INTEGRATED',
      integrationStatus: 'Not Yet in Sketch',
      lastCommunication: null,
      description: 'Hardware available; individual integration status must be verified.',
      inCurrentSketch: false,
    },
    {
      id: 'green-led',
      name: 'Green LED',
      type: 'Normal Status Indicator',
      connectionStatus: 'NOT_INTEGRATED',
      integrationStatus: 'Not Yet in Sketch',
      lastCommunication: null,
      description: 'Hardware available; individual integration status must be verified.',
      inCurrentSketch: false,
    },
    {
      id: 'esp8266',
      name: 'ESP8266',
      type: 'Wi-Fi Telemetry Module',
      connectionStatus: 'NOT_VERIFIED',
      integrationStatus: 'Pending Integration',
      lastCommunication: null,
      description: 'Communication not yet verified.',
      inCurrentSketch: false,
    },
    {
      id: 'sim800l',
      name: 'SIM800L',
      type: 'GSM / SMS Alert Module',
      connectionStatus: 'NOT_VERIFIED',
      integrationStatus: 'Pending Integration',
      lastCommunication: null,
      description: 'Integration pending verification.',
      inCurrentSketch: false,
    },
  ];
}

function getSettings() {
  return { ...currentThresholds };
}

function updateSettings(newSettings) {
  currentThresholds = { ...newSettings };
  return getSettings();
}

function resetSettings() {
  currentThresholds = { ...DEFAULT_THRESHOLDS };
  return getSettings();
}

function getAlerts(filters = {}) {
  let result = [...demoAlerts];
  if (filters.severity && filters.severity !== 'ALL') {
    result = result.filter((a) => a.severity === filters.severity.toUpperCase());
  }
  if (filters.sensor && filters.sensor !== 'ALL') {
    result = result.filter((a) => a.sensor.toLowerCase().includes(filters.sensor.toLowerCase()));
  }
  if (filters.acknowledged === 'true' || filters.acknowledged === true) {
    result = result.filter((a) => a.acknowledged);
  } else if (filters.acknowledged === 'false' || filters.acknowledged === false) {
    result = result.filter((a) => !a.acknowledged);
  }
  if (filters.search) {
    const q = filters.search.toLowerCase();
    result = result.filter(
      (a) =>
        a.description.toLowerCase().includes(q) ||
        a.sensor.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
    );
  }
  if (filters.from) {
    const fromMs = new Date(filters.from).getTime();
    if (!Number.isNaN(fromMs)) {
      result = result.filter((a) => new Date(a.timestamp).getTime() >= fromMs);
    }
  }
  if (filters.to) {
    const toMs = new Date(filters.to).getTime();
    if (!Number.isNaN(toMs)) {
      result = result.filter((a) => new Date(a.timestamp).getTime() <= toMs);
    }
  }
  return result;
}

function acknowledgeAlerts(ids) {
  const idList = Array.isArray(ids) ? ids : [ids];
  let updatedCount = 0;
  demoAlerts = demoAlerts.map((alert) => {
    if (idList.includes(alert.id) && !alert.acknowledged) {
      updatedCount += 1;
      return { ...alert, acknowledged: true, acknowledgedAt: new Date().toISOString() };
    }
    return alert;
  });
  return { updatedCount, alerts: demoAlerts };
}

module.exports = {
  getLatestDemoReading,
  setDemoOverride,
  generateDemoHistory,
  getDeviceInventory,
  getSettings,
  updateSettings,
  resetSettings,
  getAlerts,
  acknowledgeAlerts,
};
