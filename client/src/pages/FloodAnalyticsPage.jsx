import React, { useMemo, useState } from 'react';
import { BarChart3, Calendar, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useDashboard } from '../context/DashboardContext';
import EmptyState from '../components/common/EmptyState';
import { formatShortTime } from '../utils/floodLogic';

const EVENT_COLORS = {
  NORMAL: '#10b981',
  WARNING: '#f59e0b',
  DANGER: '#ef4444',
};

export default function FloodAnalyticsPage() {
  const { history, historyRange, setHistoryRange, loadHistory, alerts, mode } = useDashboard();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filteredHistory = useMemo(() => {
    return history
      .filter((item) => {
        const ts = new Date(item.timestamp).getTime();
        if (startDate && ts < new Date(startDate).getTime()) return false;
        if (endDate && ts > new Date(`${endDate}T23:59:59`).getTime()) return false;
        return true;
      })
      .map((pt) => ({
        ...pt,
        timeLabel: formatShortTime(pt.timestamp),
      }));
  }, [history, startDate, endDate]);

  const statusCounts = useMemo(() => {
    const counts = { NORMAL: 0, WARNING: 0, DANGER: 0 };
    filteredHistory.forEach((pt) => {
      if (counts[pt.floodStatus] !== undefined) {
        counts[pt.floodStatus] += 1;
      }
    });
    return [
      { name: 'NORMAL', value: counts.NORMAL, color: EVENT_COLORS.NORMAL },
      { name: 'WARNING', value: counts.WARNING, color: EVENT_COLORS.WARNING },
      { name: 'DANGER', value: counts.DANGER, color: EVENT_COLORS.DANGER },
    ];
  }, [filteredHistory]);

  const alertFrequencyData = useMemo(() => {
    const bySeverity = {
      NORMAL: alerts.filter((a) => a.severity === 'NORMAL').length,
      WARNING: alerts.filter((a) => a.severity === 'WARNING').length,
      DANGER: alerts.filter((a) => a.severity === 'DANGER').length,
    };
    return [
      { severity: 'Normal', count: bySeverity.NORMAL, fill: EVENT_COLORS.NORMAL },
      { severity: 'Warning', count: bySeverity.WARNING, fill: EVENT_COLORS.WARNING },
      { severity: 'Danger', count: bySeverity.DANGER, fill: EVENT_COLORS.DANGER },
    ];
  }, [alerts]);

  const hasDhtData = filteredHistory.some((d) => d.temperature != null || d.humidity != null);

  return (
    <div className="space-y-6">
      {/* Header & Date Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Flood Analytics</h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
              {mode === 'DEMO' ? 'SAMPLE / DEMO DATA' : 'LIVE CLOUD DATA'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Historical sensor trends, event distribution, and multi-sensor comparisons
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-slate-700 dark:text-slate-200 outline-none"
              aria-label="Start date"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-slate-700 dark:text-slate-200 outline-none"
              aria-label="End date"
            />
          </div>

          <select
            value={historyRange}
            onChange={(e) => {
              setHistoryRange(e.target.value);
              loadHistory(e.target.value, mode);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            aria-label="Select history window"
          >
            <option value="15m">Last 15 min</option>
            <option value="1h">Last 1 hour</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
          </select>
        </div>
      </div>

      {/* Event Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statusCounts.map((item) => (
          <div
            key={item.name}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {item.name} Samples ({mode})
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">
                {item.value}
              </div>
            </div>
            <div
              className="w-3 h-10 rounded-full"
              style={{ backgroundColor: item.color }}
            />
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Water-Level Distance History */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Water-Level Distance History (HC-SR04)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Ultrasonic distance in cm ({mode})
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis unit=" cm" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="waterDistance"
                  name="Water Distance (cm)"
                  stroke="#06b6d4"
                  fill="#06b6d4"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sensor Comparison: Rain vs Simulated Flow */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Sensor Comparison: Rain (HW-481) vs Simulated Flow (Potentiometer)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Potentiometer is a simulated flow input, not a physical flow sensor ({mode})
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis domain={[0, 1023]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="rainValue"
                  name="HW-481 Rain Sensor"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="simulatedInput"
                  name="Potentiometer (Simulated)"
                  stroke="#14b8a6"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Event Severity Distribution & Alert Frequency */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Condition Distribution ({mode})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Proportion of Normal, Warning, and Danger readings in selected window
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusCounts}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {statusCounts.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Alert Frequency Chart */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Alert Frequency by Severity ({mode})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Logged alert events across severity tiers
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={alertFrequencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="severity" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="count" name="Alert Count" radius={[8, 8, 0, 0]}>
                  {alertFrequencyData.map((entry) => (
                    <Cell key={entry.severity} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* DHT11 Temperature & Humidity Trends */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Temperature & Humidity Trends (DHT11)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Environmental telemetry (pending DHT11 hardware integration)
            </p>
          </div>
          <BarChart3 className="w-4 h-4 text-slate-400" />
        </div>

        {!hasDhtData ? (
          <EmptyState
            icon={Info}
            title="DHT11 Telemetry Not Yet Available"
            description="The DHT11 sensor is not yet included in the Arduino Nano sketch and its testing status is unconfirmed. No fabricated temperature or humidity data is displayed."
          />
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="temperature" name="Temperature (°C)" stroke="#f97316" />
                <Line type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#8b5cf6" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
