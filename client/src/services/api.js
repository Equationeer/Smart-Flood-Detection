import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

function extractError(error) {
  if (error.response?.data?.error) {
    return error.response.data.error;
  }
  if (error.message) {
    return error.message;
  }
  return 'Network error communicating with backend API';
}

export async function fetchLatestSensors(mode = 'DEMO') {
  try {
    const res = await apiClient.get('/sensors/latest', { params: { mode } });
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}

export async function triggerDemoScenario(payload) {
  try {
    const res = await apiClient.post('/sensors/demo-override', payload);
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}

export async function fetchSensorHistory(range = '24h', mode = 'DEMO') {
  try {
    const res = await apiClient.get('/sensors/history', { params: { range, mode } });
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}

export async function fetchAlerts(filters = {}) {
  try {
    const res = await apiClient.get('/alerts', { params: filters });
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}

export async function acknowledgeAlert(ids) {
  try {
    const payload = Array.isArray(ids) ? { ids } : { id: ids };
    const res = await apiClient.post('/alerts/acknowledge', payload);
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}

export async function fetchDeviceStatus() {
  try {
    const res = await apiClient.get('/devices/status');
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}

export async function fetchSettings() {
  try {
    const res = await apiClient.get('/settings');
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}

export async function saveSettings(thresholds) {
  try {
    const res = await apiClient.put('/settings', thresholds);
    return res.data;
  } catch (error) {
    const msg = error.response?.data?.details?.join(' ') || extractError(error);
    throw new Error(msg);
  }
}

export async function resetSettingsToDefaults() {
  try {
    const res = await apiClient.put('/settings', { reset: true });
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}

export async function fetchCloudStatus() {
  try {
    const res = await apiClient.get('/cloud/status');
    return res.data;
  } catch (error) {
    throw new Error(extractError(error));
  }
}
