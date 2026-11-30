const axios = require('axios');
const { calculateFloodStatus } = require('../utils/floodLogic');

const CLOUD_PROVIDER = (process.env.CLOUD_PROVIDER || 'thingspeak').toLowerCase();

const THINGSPEAK_CONFIG = {
  baseUrl: process.env.THINGSPEAK_BASE_URL || 'https://api.thingspeak.com',
  channelId: process.env.THINGSPEAK_CHANNEL_ID || '',
  readApiKey: process.env.THINGSPEAK_READ_API_KEY || '',
  fields: {
    waterDistance: process.env.THINGSPEAK_FIELD_WATER || 'field1',
    rainValue: process.env.THINGSPEAK_FIELD_RAIN || 'field2',
    simulatedInput: process.env.THINGSPEAK_FIELD_POT || 'field3',
    temperature: process.env.THINGSPEAK_FIELD_TEMP || 'field4',
    humidity: process.env.THINGSPEAK_FIELD_HUMIDITY || 'field5',
  },
};

const THINGSBOARD_CONFIG = {
  baseUrl: process.env.THINGSBOARD_BASE_URL || '',
  deviceId: process.env.THINGSBOARD_DEVICE_ID || '',
  jwtToken: process.env.THINGSBOARD_JWT_TOKEN || '',
};

let lastSuccessfulSync = null;
let lastCloudError = null;

function parseNumberOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function isCloudConfigured() {
  if (CLOUD_PROVIDER === 'thingsboard') {
    return Boolean(THINGSBOARD_CONFIG.baseUrl && THINGSBOARD_CONFIG.deviceId && THINGSBOARD_CONFIG.jwtToken);
  }
  return Boolean(THINGSPEAK_CONFIG.channelId && THINGSPEAK_CONFIG.readApiKey);
}

function mapThingSpeakFeed(feed, thresholds) {
  const waterDistance = parseNumberOrNull(feed[THINGSPEAK_CONFIG.fields.waterDistance]);
  const rainValue = parseNumberOrNull(feed[THINGSPEAK_CONFIG.fields.rainValue]);
  const simulatedInput = parseNumberOrNull(feed[THINGSPEAK_CONFIG.fields.simulatedInput]);
  const temperature = parseNumberOrNull(feed[THINGSPEAK_CONFIG.fields.temperature]);
  const humidity = parseNumberOrNull(feed[THINGSPEAK_CONFIG.fields.humidity]);

  const { floodStatus, buzzerActive, reasons } = calculateFloodStatus(
    { waterDistance, rainValue, simulatedInput },
    thresholds
  );

  return {
    waterDistance,
    rainValue,
    simulatedInput,
    temperature,
    humidity,
    floodStatus,
    buzzerActive,
    statusReasons: reasons,
    timestamp: feed.created_at || new Date().toISOString(),
    dataSource: 'LIVE',
  };
}

async function fetchLatestFromCloud(thresholds) {
  if (!isCloudConfigured()) {
    const err = new Error(
      `Cloud provider (${CLOUD_PROVIDER}) is not configured. Set credentials in .env to enable LIVE mode.`
    );
    err.code = 'CLOUD_NOT_CONFIGURED';
    throw err;
  }

  try {
    if (CLOUD_PROVIDER === 'thingsboard') {
      const url = `${THINGSBOARD_CONFIG.baseUrl.replace(/\/$/, '')}/api/plugins/telemetry/DEVICE/${THINGSBOARD_CONFIG.deviceId}/values/timeseries`;
      const response = await axios.get(url, {
        params: { keys: 'waterDistance,rainValue,simulatedInput,temperature,humidity' },
        headers: { 'X-Authorization': `Bearer ${THINGSBOARD_CONFIG.jwtToken}` },
        timeout: 8000,
      });

      const data = response.data || {};
      const extractLatest = (key) => parseNumberOrNull(data[key]?.[0]?.value);
      const waterDistance = extractLatest('waterDistance');
      const rainValue = extractLatest('rainValue');
      const simulatedInput = extractLatest('simulatedInput');
      const temperature = extractLatest('temperature');
      const humidity = extractLatest('humidity');
      const ts = data.waterDistance?.[0]?.ts || Date.now();

      const { floodStatus, buzzerActive, reasons } = calculateFloodStatus(
        { waterDistance, rainValue, simulatedInput },
        thresholds
      );

      lastSuccessfulSync = new Date().toISOString();
      lastCloudError = null;

      return {
        reading: {
          waterDistance,
          rainValue,
          simulatedInput,
          temperature,
          humidity,
          floodStatus,
          buzzerActive,
          statusReasons: reasons,
          timestamp: new Date(ts).toISOString(),
          dataSource: 'LIVE',
        },
        lastSyncTime: lastSuccessfulSync,
        provider: 'ThingsBoard',
      };
    }

    // Default: ThingSpeak
    const url = `${THINGSPEAK_CONFIG.baseUrl.replace(/\/$/, '')}/channels/${THINGSPEAK_CONFIG.channelId}/feeds.json`;
    const response = await axios.get(url, {
      params: {
        api_key: THINGSPEAK_CONFIG.readApiKey,
        results: 1,
      },
      timeout: 8000,
    });

    const feeds = response.data?.feeds || [];
    if (feeds.length === 0) {
      throw new Error('ThingSpeak channel returned no sensor feeds.');
    }

    const reading = mapThingSpeakFeed(feeds[0], thresholds);
    lastSuccessfulSync = new Date().toISOString();
    lastCloudError = null;

    return {
      reading,
      lastSyncTime: lastSuccessfulSync,
      provider: 'ThingSpeak',
    };
  } catch (error) {
    lastCloudError = error.message || 'Failed to fetch data from cloud platform';
    throw error;
  }
}

async function fetchHistoryFromCloud(resultsCount = 60, thresholds) {
  if (!isCloudConfigured()) {
    const err = new Error(`Cloud provider (${CLOUD_PROVIDER}) is not configured.`);
    err.code = 'CLOUD_NOT_CONFIGURED';
    throw err;
  }

  try {
    if (CLOUD_PROVIDER === 'thingsboard') {
      const endTs = Date.now();
      const startTs = endTs - 24 * 60 * 60 * 1000;
      const url = `${THINGSBOARD_CONFIG.baseUrl.replace(/\/$/, '')}/api/plugins/telemetry/DEVICE/${THINGSBOARD_CONFIG.deviceId}/values/timeseries`;
      const response = await axios.get(url, {
        params: {
          keys: 'waterDistance,rainValue,simulatedInput,temperature,humidity',
          startTs,
          endTs,
          limit: resultsCount,
        },
        headers: { 'X-Authorization': `Bearer ${THINGSBOARD_CONFIG.jwtToken}` },
        timeout: 10000,
      });

      const data = response.data || {};
      const baseSeries = data.waterDistance || [];
      const history = baseSeries.map((entry, idx) => {
        const reading = {
          waterDistance: parseNumberOrNull(entry.value),
          rainValue: parseNumberOrNull(data.rainValue?.[idx]?.value),
          simulatedInput: parseNumberOrNull(data.simulatedInput?.[idx]?.value),
          temperature: parseNumberOrNull(data.temperature?.[idx]?.value),
          humidity: parseNumberOrNull(data.humidity?.[idx]?.value),
        };
        const { floodStatus, buzzerActive } = calculateFloodStatus(reading, thresholds);
        return {
          ...reading,
          floodStatus,
          buzzerActive,
          timestamp: new Date(entry.ts).toISOString(),
          dataSource: 'LIVE',
        };
      });

      lastSuccessfulSync = new Date().toISOString();
      lastCloudError = null;
      return history;
    }

    const url = `${THINGSPEAK_CONFIG.baseUrl.replace(/\/$/, '')}/channels/${THINGSPEAK_CONFIG.channelId}/feeds.json`;
    const response = await axios.get(url, {
      params: {
        api_key: THINGSPEAK_CONFIG.readApiKey,
        results: Math.min(resultsCount, 8000),
      },
      timeout: 10000,
    });

    const feeds = response.data?.feeds || [];
    lastSuccessfulSync = new Date().toISOString();
    lastCloudError = null;
    return feeds.map((feed) => mapThingSpeakFeed(feed, thresholds));
  } catch (error) {
    lastCloudError = error.message || 'Failed to fetch historical feeds from cloud';
    throw error;
  }
}

function getCloudStatus() {
  return {
    provider: CLOUD_PROVIDER === 'thingsboard' ? 'ThingsBoard' : 'ThingSpeak',
    configured: isCloudConfigured(),
    lastSuccessfulSync,
    lastCloudError,
  };
}

module.exports = {
  isCloudConfigured,
  fetchLatestFromCloud,
  fetchHistoryFromCloud,
  getCloudStatus,
};
