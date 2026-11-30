const express = require('express');
const router = express.Router();
const { validateThresholds } = require('../utils/floodLogic');
const {
  isCloudConfigured,
  fetchLatestFromCloud,
  fetchHistoryFromCloud,
  getCloudStatus,
} = require('../services/cloudService');
const {
  getLatestDemoReading,
  setDemoOverride,
  generateDemoHistory,
  getDeviceInventory,
  getSettings,
  updateSettings,
  resetSettings,
  getAlerts,
  acknowledgeAlerts,
} = require('../data/demoStore');

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    cloud: getCloudStatus(),
  });
});

router.get('/cloud/status', (req, res) => {
  res.json(getCloudStatus());
});

router.get('/sensors/latest', async (req, res) => {
  const mode = (req.query.mode || 'DEMO').toUpperCase();
  const thresholds = getSettings();

  if (mode === 'LIVE') {
    if (!isCloudConfigured()) {
      return res.status(503).json({
        error: 'Cloud integration is not configured. Set ThingSpeak or ThingsBoard credentials in .env, or switch to DEMO mode.',
        code: 'CLOUD_NOT_CONFIGURED',
        cloud: getCloudStatus(),
      });
    }

    try {
      const result = await fetchLatestFromCloud(thresholds);
      return res.json({
        ...result.reading,
        lastSyncTime: result.lastSyncTime,
        provider: result.provider,
      });
    } catch (error) {
      return res.status(502).json({
        error: error.message || 'Failed to retrieve live telemetry from cloud platform.',
        code: 'CLOUD_FETCH_ERROR',
        cloud: getCloudStatus(),
      });
    }
  }

  // DEMO mode
  const demoReading = getLatestDemoReading();
  return res.json({
    ...demoReading,
    lastSyncTime: new Date().toISOString(),
    provider: 'Demo Simulator',
  });
});

router.post('/sensors/demo-override', (req, res) => {
  const { preset, custom } = req.body || {};
  const result = setDemoOverride(custom || preset || 'AUTO');
  const reading = getLatestDemoReading();
  res.json({
    override: result,
    reading: {
      ...reading,
      lastSyncTime: new Date().toISOString(),
      provider: 'Demo Simulator',
    },
  });
});

router.get('/sensors/history', async (req, res) => {
  const mode = (req.query.mode || 'DEMO').toUpperCase();
  const range = req.query.range || '24h';
  const thresholds = getSettings();

  if (mode === 'LIVE') {
    if (!isCloudConfigured()) {
      return res.status(503).json({
        error: 'Cloud integration is not configured for LIVE history.',
        code: 'CLOUD_NOT_CONFIGURED',
      });
    }

    try {
      const countMap = { '15m': 20, '1h': 40, '24h': 120, '7d': 300 };
      const resultsCount = countMap[range] || 100;
      const history = await fetchHistoryFromCloud(resultsCount, thresholds);
      return res.json({
        range,
        dataSource: 'LIVE',
        count: history.length,
        data: history,
      });
    } catch (error) {
      return res.status(502).json({
        error: error.message || 'Failed to retrieve live historical telemetry.',
        code: 'CLOUD_FETCH_ERROR',
      });
    }
  }

  const history = generateDemoHistory(range);
  return res.json({
    range,
    dataSource: 'DEMO',
    count: history.length,
    data: history,
  });
});

router.get('/alerts', (req, res) => {
  const alerts = getAlerts(req.query);
  res.json({
    dataSource: 'DEMO',
    count: alerts.length,
    alerts,
  });
});

router.post('/alerts/acknowledge', (req, res) => {
  const { id, ids } = req.body || {};
  const targetIds = ids || (id ? [id] : null);

  if (!targetIds || targetIds.length === 0) {
    return res.status(400).json({ error: 'Provide alert id or ids array to acknowledge.' });
  }

  const result = acknowledgeAlerts(targetIds);
  return res.json({
    message: `Acknowledged ${result.updatedCount} alert(s).`,
    updatedCount: result.updatedCount,
    alerts: result.alerts,
  });
});

router.get('/devices/status', (req, res) => {
  const devices = getDeviceInventory();
  res.json({
    cloud: getCloudStatus(),
    devices,
  });
});

router.get('/settings', (req, res) => {
  res.json({
    thresholds: getSettings(),
    note: 'Prototype demonstration thresholds only. Must be calibrated before real-world deployment.',
  });
});

router.put('/settings', (req, res) => {
  if (req.body?.reset === true) {
    const reset = resetSettings();
    return res.json({
      message: 'Settings reset to prototype defaults.',
      thresholds: reset,
    });
  }

  const validation = validateThresholds(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      error: 'Validation failed',
      details: validation.errors,
    });
  }

  const updated = updateSettings(validation.sanitized);
  return res.json({
    message: 'Prototype threshold settings saved.',
    thresholds: updated,
  });
});

module.exports = router;
