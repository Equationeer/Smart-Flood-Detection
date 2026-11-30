import React, { useState } from 'react';
import {
  Waves,
  CloudRain,
  Gauge,
  Thermometer,
  Droplets,
  Clock,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { useDashboard } from '../context/DashboardContext';
import StatusBadge from '../components/common/StatusBadge';
import { SkeletonChart } from '../components/common/SkeletonCard';
import EmptyState from '../components/common/EmptyState';
import DemoScenarioBar from '../components/widgets/DemoScenarioBar';
import { formatTimestamp, formatShortTime, isRainWet } from '../utils/floodLogic';

const TIME_RANGES = [
  { key: '15m', label: 'Last 15 min' },
  { key: '1h', label: 'Last 1 hour' },
  { key: '24h', label: 'Last 24 hours' },
  { key: '7d', label: 'Last 7 days' },
];

export default function LiveMonitoringPage() {
  const {
    latestReading,
    history,
    historyRange,
    setHistoryRange,
    historyLoading,
    loadHistory,
    settings,
    mode,
  } = useDashboard();

  const [selectedSensor, setSelectedSensor] = useState('ALL');

  const handleRangeChange = (rangeKey) => {
    setHistoryRange(rangeKey);
    loadHistory(rangeKey, mode);
  };

  const chartData = history.map((pt) => ({
    ...pt,
    timeLabel: formatShortTime(pt.timestamp),
  }));

  const getWaterStatus = (val) => {
    if (val === null || val === undefined) return 'UNAVAILABLE';
    if (val <= settings.waterDangerThreshold) return 'DANGER';
    if (val <= settings.waterWarningThreshold) return 'WARNING';
    return 'NORMAL';
  };

  const getRainStatus = (val) => {
    if (val === null || val === undefined) return 'UNAVAILABLE';
    return isRainWet(val, settings) ? 'WARNING' : 'NORMAL';
  };

  const getPotStatus = (val) => {
    if (val === null || val === undefined) return 'UNAVAILABLE';
    if (val >= settings.potDangerThreshold) return 'DANGER';
    if (val >= settings.potWarningThreshold) return 'WARNING';
    return 'NORMAL';
  };

  const sensors = [
    {
      id: 'hc-sr04',
      name: 'HC-SR04 Ultrasonic Sensor',
      subtitle: 'Mounted above water — smaller distance = higher water level',
      reading: latestReading?.waterDistance,
      unit: 'cm',
      normalRange: `> ${settings.waterWarningThreshold} cm`,
      status: getWaterStatus(latestReading?.waterDistance),
      icon: Waves,
      color: '#06b6d4',
      dataKey: 'waterDistance',
      warnLine: settings.waterWarningThreshold,
      dangerLine: settings.waterDangerThreshold,
      chartType: 'area',
    },
    {
      id: 'hw-481',
      name: 'HW-481 Rain Sensor',
      subtitle: `Wet condition: ${settings.rainWetCondition === 'above' ? '>' : '<'} ${settings.rainWetThreshold} (configurable)`,
      reading: latestReading?.rainValue,
      unit: 'ADC (0–1023)',
      normalRange:
        settings.rainWetCondition === 'above'
          ? `<= ${settings.rainWetThreshold}`
          : `>= ${settings.rainWetThreshold}`,
      status: getRainStatus(latestReading?.rainValue),
      icon: CloudRain,
      color: '#3b82f6',
      dataKey: 'rainValue',
      warnLine: settings.rainWetThreshold,
      dangerLine: null,
      chartType: 'line',
    },
    {
      id: 'potentiometer',
      name: 'Potentiometer (Simulated Flow Input)',
      subtitle: 'Simulated flow-related input — NOT an actual flow sensor',
      reading: latestReading?.simulatedInput,
      unit: 'ADC (0–1023)',
      normalRange: `< ${settings.potWarningThreshold}`,
      status: getPotStatus(latestReading?.simulatedInput),
      icon: Gauge,
      color: '#14b8a6',
      dataKey: 'simulatedInput',
      warnLine: settings.potWarningThreshold,
      dangerLine: settings.potDangerThreshold,
      chartType: 'line',
      isSimulated: true,
    },
    {
      id: 'dht11-temp',
      name: 'DHT11 Temperature',
      subtitle: 'Not yet integrated in Arduino Nano sketch',
      reading: latestReading?.temperature,
      unit: '°C',
      normalRange: 'Not configured',
      status: latestReading?.temperature != null ? 'NORMAL' : 'UNAVAILABLE',
      icon: Thermometer,
      color: '#f97316',
      dataKey: 'temperature',
      warnLine: null,
      dangerLine: null,
      chartType: 'line',
    },
    {
      id: 'dht11-hum',
      name: 'DHT11 Humidity',
      subtitle: 'Testing status not confirmed — reports null until wired',
      reading: latestReading?.humidity,
      unit: '% RH',
      normalRange: 'Not configured',
      status: latestReading?.humidity != null ? 'NORMAL' : 'UNAVAILABLE',
      icon: Droplets,
      color: '#8b5cf6',
      dataKey: 'humidity',
      warnLine: null,
      dangerLine: null,
      chartType: 'line',
    },
  ];

  const visibleSensors =
    selectedSensor === 'ALL' ? sensors : sensors.filter((s) => s.id === selectedSensor);

  return (
    <div className="space-y-6">
      <DemoScenarioBar />
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Live Sensor Monitoring
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Real-time telemetry & interactive historical charts ({mode} mode)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sensor Filter */}
          <select
            value={selectedSensor}
            onChange={(e) => setSelectedSensor(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            aria-label="Filter by sensor"
          >
            <option value="ALL">All Sensors (5)</option>
            {sensors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Time Filters */}
          <div className="flex items-center rounded-lg p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {TIME_RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => handleRangeChange(r.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  historyRange === r.key
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sensor Cards + Interactive Charts */}
      <div className="grid grid-cols-1 gap-6">
        {visibleSensors.map((sensor) => {
          const Icon = sensor.icon;
          const isUnavailable = sensor.reading === null || sensor.reading === undefined;

          return (
            <div
              key={sensor.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5"
            >
              {/* Sensor Metadata Row */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-start gap-3">
                  <div
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
                    style={{ color: sensor.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {sensor.name}
                      </h3>
                      {sensor.isSimulated && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-500">
                          SIMULATED FLOW INPUT
                        </span>
                      )}
                      {sensor.status === 'UNAVAILABLE' ? (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-500/15 text-slate-400">
                          UNAVAILABLE
                        </span>
                      ) : (
                        <StatusBadge status={sensor.status} size="sm" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {sensor.subtitle}
                    </p>
                  </div>
                </div>

                {/* Live Values Strip */}
                <div className="grid grid-cols-3 gap-4 sm:gap-6 text-xs">
                  <div>
                    <div className="text-slate-400">Current Reading</div>
                    <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                      {isUnavailable ? 'null' : sensor.reading}{' '}
                      <span className="text-xs font-normal text-slate-500">{sensor.unit}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Normal Range</div>
                    <div className="font-mono font-semibold text-slate-700 dark:text-slate-200 mt-1">
                      {sensor.normalRange}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Last Updated
                    </div>
                    <div className="font-mono text-slate-600 dark:text-slate-300 mt-1">
                      {latestReading?.timestamp ? formatTimestamp(latestReading.timestamp) : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Historical Chart */}
              {historyLoading ? (
                <SkeletonChart height="h-56" />
              ) : isUnavailable && chartData.every((d) => d[sensor.dataKey] == null) ? (
                <EmptyState
                  icon={Info}
                  title="Sensor Data Unavailable"
                  description={`${sensor.name} is not yet integrated into the Arduino Nano sketch. Readings are reported as null rather than fabricated.`}
                />
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    {sensor.chartType === 'area' ? (
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id={`grad-${sensor.id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={sensor.color} stopOpacity={0.35} />
                            <stop offset="95%" stopColor={sensor.color} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                        <XAxis dataKey="timeLabel" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#1e293b',
                            borderRadius: '0.75rem',
                            fontSize: '12px',
                            color: '#f8fafc',
                          }}
                        />
                        {sensor.warnLine != null && (
                          <ReferenceLine y={sensor.warnLine} stroke="#f59e0b" strokeDasharray="4 4" />
                        )}
                        {sensor.dangerLine != null && (
                          <ReferenceLine y={sensor.dangerLine} stroke="#ef4444" strokeDasharray="4 4" />
                        )}
                        <Area
                          type="monotone"
                          dataKey={sensor.dataKey}
                          name={sensor.name}
                          stroke={sensor.color}
                          strokeWidth={2}
                          fill={`url(#grad-${sensor.id})`}
                        />
                      </AreaChart>
                    ) : (
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                        <XAxis dataKey="timeLabel" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#1e293b',
                            borderRadius: '0.75rem',
                            fontSize: '12px',
                            color: '#f8fafc',
                          }}
                        />
                        {sensor.warnLine != null && (
                          <ReferenceLine y={sensor.warnLine} stroke="#f59e0b" strokeDasharray="4 4" />
                        )}
                        {sensor.dangerLine != null && (
                          <ReferenceLine y={sensor.dangerLine} stroke="#ef4444" strokeDasharray="4 4" />
                        )}
                        <Line
                          type="monotone"
                          dataKey={sensor.dataKey}
                          name={sensor.name}
                          stroke={sensor.color}
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
