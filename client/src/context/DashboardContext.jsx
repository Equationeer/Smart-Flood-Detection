import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  fetchLatestSensors,
  triggerDemoScenario,
  fetchSensorHistory,
  fetchAlerts,
  fetchDeviceStatus,
  fetchSettings,
  fetchCloudStatus,
  acknowledgeAlert as apiAcknowledgeAlert,
  saveSettings as apiSaveSettings,
  resetSettingsToDefaults as apiResetSettings,
} from '../services/api';
import { DEFAULT_THRESHOLDS, isDataStale } from '../utils/floodLogic';

const DashboardContext = createContext(null);

export function DashboardProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('sfd_theme') || 'dark');
  const [mode, setMode] = useState('DEMO'); // 'DEMO' or 'LIVE'
  const [demoPreset, setDemoPreset] = useState('AUTO');
  const [latestReading, setLatestReading] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyRange, setHistoryRange] = useState('24h');
  const [alerts, setAlerts] = useState([]);
  const [devices, setDevices] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_THRESHOLDS);
  const [cloudStatus, setCloudStatus] = useState({ provider: 'ThingSpeak', configured: false });
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);

  const prevStatusRef = useRef(null);

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('sfd_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshLatest = useCallback(
    async (targetMode = mode) => {
      try {
        const data = await fetchLatestSensors(targetMode);
        setLatestReading(data);
        setLastSyncTime(data.lastSyncTime || new Date().toISOString());
        setError(null);

        if (prevStatusRef.current && prevStatusRef.current !== data.floodStatus) {
          if (data.floodStatus === 'DANGER') {
            addToast(`DANGER: Flood threshold exceeded! Buzzer active (${data.dataSource})`, 'danger');
          } else if (data.floodStatus === 'WARNING') {
            addToast(`WARNING: Elevated water/rain condition detected (${data.dataSource})`, 'warning');
          } else {
            addToast(`NORMAL: Conditions returned to normal (${data.dataSource})`, 'success');
          }
        }
        prevStatusRef.current = data.floodStatus;

        // Append latest reading to live chart history if in range
        setHistory((prev) => {
          if (!prev.length) return prev;
          const lastTs = new Date(prev[prev.length - 1].timestamp).getTime();
          const newTs = new Date(data.timestamp).getTime();
          if (newTs > lastTs) {
            return [...prev.slice(-119), data];
          }
          return prev;
        });
      } catch (err) {
        setError(err.message);
        if (targetMode === 'LIVE') {
          addToast(`Live telemetry error: ${err.message}`, 'danger');
        }
      }
    },
    [mode, addToast]
  );

  const loadHistory = useCallback(
    async (range = historyRange, targetMode = mode) => {
      setHistoryLoading(true);
      try {
        const res = await fetchSensorHistory(range, targetMode);
        setHistory(res.data || []);
      } catch (err) {
        setHistory([]);
        addToast(`History load failed: ${err.message}`, 'warning');
      } finally {
        setHistoryLoading(false);
      }
    },
    [historyRange, mode, addToast]
  );

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, devicesRes, alertsRes, cloudRes] = await Promise.all([
        fetchSettings(),
        fetchDeviceStatus(),
        fetchAlerts(),
        fetchCloudStatus(),
      ]);
      setSettings(settingsRes.thresholds || DEFAULT_THRESHOLDS);
      setDevices(devicesRes.devices || []);
      setAlerts(alertsRes.alerts || []);
      setCloudStatus(cloudRes || { provider: 'ThingSpeak', configured: false });

      await Promise.all([refreshLatest(mode), loadHistory(historyRange, mode)]);
    } catch (err) {
      setError(err.message);
      addToast(`Initialization error: ${err.message}`, 'danger');
    } finally {
      setLoading(false);
    }
  }, [mode, historyRange, refreshLatest, loadHistory, addToast]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Poll every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refreshLatest(mode);
    }, 10000);
    return () => clearInterval(interval);
  }, [mode, refreshLatest]);

  const switchMode = useCallback(
    (nextMode) => {
      if (nextMode === mode) return;
      prevStatusRef.current = null;
      setMode(nextMode);
      addToast(
        nextMode === 'LIVE'
          ? 'Switched to LIVE Cloud Mode (ThingSpeak/ThingsBoard)'
          : 'Switched to DEMO Mode (Sample Simulated Data)',
        'info'
      );
    },
    [mode, addToast]
  );

  const handleAcknowledgeAlert = useCallback(
    async (ids) => {
      try {
        const res = await apiAcknowledgeAlert(ids);
        setAlerts(res.alerts || []);
        addToast(res.message || 'Alert acknowledged', 'success');
      } catch (err) {
        addToast(`Acknowledge failed: ${err.message}`, 'danger');
      }
    },
    [addToast]
  );

  const handleSaveSettings = useCallback(
    async (newThresholds) => {
      const res = await apiSaveSettings(newThresholds);
      setSettings(res.thresholds);
      addToast('Prototype threshold settings saved', 'success');
      await Promise.all([refreshLatest(mode), loadHistory(historyRange, mode)]);
      return res.thresholds;
    },
    [mode, historyRange, refreshLatest, loadHistory, addToast]
  );

  const handleResetSettings = useCallback(async () => {
    const res = await apiResetSettings();
    setSettings(res.thresholds);
    addToast('Thresholds reset to prototype defaults', 'info');
    await Promise.all([refreshLatest(mode), loadHistory(historyRange, mode)]);
    return res.thresholds;
  }, [mode, historyRange, refreshLatest, loadHistory, addToast]);

  const triggerDemoPreset = useCallback(
    async (preset) => {
      try {
        const res = await triggerDemoScenario({ preset });
        setDemoPreset(preset);
        if (res.reading) {
          setLatestReading(res.reading);
          setLastSyncTime(res.reading.lastSyncTime || new Date().toISOString());
          if (prevStatusRef.current !== res.reading.floodStatus) {
            if (res.reading.floodStatus === 'DANGER') {
              addToast('DEMO TRIGGERED: DANGER — Flood threshold exceeded! Buzzer active.', 'danger');
            } else if (res.reading.floodStatus === 'WARNING') {
              addToast('DEMO TRIGGERED: WARNING — Elevated rain/water condition.', 'warning');
            } else {
              addToast('DEMO TRIGGERED: NORMAL — Safe baseline.', 'success');
            }
          }
          prevStatusRef.current = res.reading.floodStatus;
          setHistory((prev) => [...prev.slice(-119), res.reading]);
        }
      } catch (err) {
        addToast(`Demo trigger failed: ${err.message}`, 'danger');
      }
    },
    [addToast]
  );

  const triggerDemoCustom = useCallback(
    async (customValues) => {
      try {
        const res = await triggerDemoScenario({ custom: customValues });
        setDemoPreset('CUSTOM');
        if (res.reading) {
          setLatestReading(res.reading);
          setLastSyncTime(res.reading.lastSyncTime || new Date().toISOString());
          if (prevStatusRef.current !== res.reading.floodStatus) {
            if (res.reading.floodStatus === 'DANGER') {
              addToast('Flood Danger! Buzzer activated.', 'danger');
            } else if (res.reading.floodStatus === 'WARNING') {
              addToast('Warning: Rain or rising water detected.', 'warning');
            } else {
              addToast('Safe: Conditions are normal.', 'success');
            }
          }
          prevStatusRef.current = res.reading.floodStatus;
          setHistory((prev) => [...prev.slice(-119), res.reading]);
        }
      } catch (err) {
        addToast(`Demo update failed: ${err.message}`, 'danger');
      }
    },
    [addToast]
  );

  const isStale = lastSyncTime ? isDataStale(lastSyncTime, 45) : false;

  const value = {
    theme,
    toggleTheme,
    mode,
    switchMode,
    demoPreset,
    triggerDemoPreset,
    triggerDemoCustom,
    latestReading,
    history,
    historyRange,
    setHistoryRange,
    historyLoading,
    loadHistory,
    alerts,
    handleAcknowledgeAlert,
    devices,
    settings,
    handleSaveSettings,
    handleResetSettings,
    cloudStatus,
    lastSyncTime,
    isStale,
    loading,
    error,
    refreshLatest,
    toasts,
    addToast,
    removeToast,
  };

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider');
  return ctx;
}
