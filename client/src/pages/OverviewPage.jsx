import React from 'react';
import { Link } from 'react-router-dom';
import {
  Waves,
  CloudRain,
  Gauge,
  Thermometer,
  Droplets,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  VolumeX,
  Cpu,
  Wifi,
  Smartphone,
  ArrowRight,
  Clock,
  Activity,
  BarChart3,
  BellRing,
  Settings,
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
import { SkeletonCard, SkeletonChart } from '../components/common/SkeletonCard';
import WaterLevelVisualizer from '../components/widgets/WaterLevelVisualizer';
import DemoScenarioBar from '../components/widgets/DemoScenarioBar';
import { formatTimestamp, formatShortTime, isRainWet } from '../utils/floodLogic';

const STATUS_HERO = {
  NORMAL: {
    border: 'border-emerald-500/35',
    bg: 'bg-gradient-to-br from-emerald-500/10 via-white to-cyan-500/5 dark:from-emerald-950/50 dark:via-slate-900/90 dark:to-slate-950',
    icon: CheckCircle2,
    iconColor: 'text-emerald-500',
    headline: 'Everything Looks Safe',
    subtext: 'Water level is low and no flood danger is detected.',
  },
  WARNING: {
    border: 'border-amber-500/45',
    bg: 'bg-gradient-to-br from-amber-500/10 via-white to-orange-500/5 dark:from-amber-950/40 dark:via-slate-900/90 dark:to-slate-950',
    icon: AlertTriangle,
    iconColor: 'text-amber-500',
    headline: 'Watch Out — Elevated Conditions',
    subtext: 'Rain is detected or water is starting to rise. Buzzer stays silent.',
  },
  DANGER: {
    border: 'border-red-500/60',
    bg: 'bg-gradient-to-br from-red-500/15 via-white to-rose-500/5 dark:from-red-950/50 dark:via-slate-900/90 dark:to-slate-950',
    icon: ShieldAlert,
    iconColor: 'text-red-500',
    headline: 'Flood Danger — Alarm Active!',
    subtext: 'Critical threshold crossed! Hardware buzzer is activated.',
  },
};

export default function OverviewPage() {
  const { latestReading, history, alerts, devices, settings, loading, mode } = useDashboard();

  const status = latestReading?.floodStatus || 'NORMAL';
  const hero = STATUS_HERO[status] || STATUS_HERO.NORMAL;
  const HeroIcon = hero.icon;

  const rainWet = isRainWet(latestReading?.rainValue, settings);
  const recentAlerts = alerts.slice(0, 3);

  const coreModules = ['arduino-nano', 'esp8266', 'sim800l']
    .map((id) => devices.find((d) => d.id === id))
    .filter(Boolean);

  const chartData = history.slice(-24).map((pt) => ({
    ...pt,
    timeLabel: formatShortTime(pt.timestamp),
  }));

  const potPercent =
    latestReading?.simulatedInput != null
      ? Math.min(100, Math.max(0, (latestReading.simulatedInput / 1023) * 100))
      : 0;

  if (loading && !latestReading) {
    return (
      <div className="space-y-6">
        <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-900 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonChart />
          <SkeletonChart />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Interactive Demo Controls */}
      <DemoScenarioBar />

      {/* 1. Main Status & Animated Water Tank */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div
          className={`lg:col-span-2 rounded-2xl border ${hero.border} ${hero.bg} p-6 flex flex-col justify-between gap-6 shadow-lg transition-all duration-300`}
        >
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              {status === 'DANGER' && (
                <span className="absolute inset-0 rounded-2xl bg-red-500/40 animate-sonar" />
              )}
              <div
                className={`relative p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800 shadow-sm ${hero.iconColor} ${
                  status === 'NORMAL' ? 'animate-float' : ''
                }`}
              >
                <HeroIcon className="w-9 h-9" />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <StatusBadge status={status} size="lg" />
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {latestReading?.dataSource === 'LIVE' ? 'Live Hardware' : 'Demo Mode'}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {hero.headline}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                {hero.subtext}
              </p>
              {latestReading?.statusReasons?.length > 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Reason: {latestReading.statusReasons[0]}
                </p>
              )}
            </div>
          </div>

          {/* Simple Hardware Indicators */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200/70 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center gap-3">
              {/* Buzzer State */}
              <div
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  latestReading?.buzzerActive
                    ? 'bg-red-500/20 border-red-500/40 text-red-600 dark:text-red-300'
                    : 'bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {latestReading?.buzzerActive ? (
                  <Volume2 className="w-4 h-4 text-red-500 animate-bounce" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <span>Buzzer: {latestReading?.buzzerActive ? 'ON (Danger Only)' : 'Silent'}</span>
              </div>

              {/* LED Lights Preview */}
              <div
                className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-xs text-slate-600 dark:text-slate-300"
                title="Software preview of status LEDs"
              >
                <span className="font-medium">Status Lights:</span>
                <span
                  className={`w-3 h-3 rounded-full transition-all ${
                    status === 'NORMAL'
                      ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                />
                <span
                  className={`w-3 h-3 rounded-full transition-all ${
                    status === 'WARNING'
                      ? 'bg-amber-500 shadow-[0_0_10px_#f59e0b]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                />
                <span
                  className={`w-3 h-3 rounded-full transition-all ${
                    status === 'DANGER'
                      ? 'bg-red-500 shadow-[0_0_12px_#ef4444] animate-pulse'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 bg-white/80 dark:bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800">
              <Clock className="w-3.5 h-3.5 text-cyan-500" />
              <span className="font-mono">
                {latestReading?.timestamp ? formatTimestamp(latestReading.timestamp) : 'Waiting...'}
              </span>
            </div>
          </div>
        </div>

        {/* Animated Water Tank */}
        <WaterLevelVisualizer
          waterDistance={latestReading?.waterDistance}
          warningThreshold={settings.waterWarningThreshold}
          dangerThreshold={settings.waterDangerThreshold}
          floodStatus={status}
        />
      </section>

      {/* 2. Simple Sensor Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* Water Level */}
        <Link
          to="/live"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 hover:border-cyan-500/50 hover:-translate-y-0.5 transition-all"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Water Distance
            </span>
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-500">
              <Waves className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
              {latestReading?.waterDistance ?? '--'}
            </span>
            <span className="text-sm text-slate-500">cm</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Sensor: HC-SR04 • Safe when above {settings.waterWarningThreshold} cm
          </p>
        </Link>

        {/* Rain Sensor */}
        <Link
          to="/live"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 hover:border-cyan-500/50 hover:-translate-y-0.5 transition-all"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Rain Detection
            </span>
            <div className="relative p-2 rounded-lg bg-blue-500/10 text-blue-500 overflow-hidden">
              <CloudRain className={`w-4 h-4 ${rainWet ? 'animate-rain' : ''}`} />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span
              className={`text-2xl font-bold ${
                latestReading?.rainValue == null
                  ? 'text-slate-400'
                  : rainWet
                  ? 'text-amber-500'
                  : 'text-emerald-500'
              }`}
            >
              {latestReading?.rainValue == null
                ? 'Unavailable'
                : rainWet
                ? 'Raining / Wet'
                : 'Dry'}
            </span>
            <span className="text-xs font-mono text-slate-400">
              Value: {latestReading?.rainValue ?? '--'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Sensor: HW-481 • Triggers Warning when wet
          </p>
        </Link>

        {/* Simulated Flow (Potentiometer) */}
        <Link
          to="/live"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 hover:border-cyan-500/50 hover:-translate-y-0.5 transition-all"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Simulated Flow Knob
            </span>
            <div className="p-2 rounded-lg bg-teal-500/10 text-teal-500">
              <Gauge className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                {latestReading?.simulatedInput ?? '--'}
              </span>
              <span className="text-xs text-slate-500">/ 1023</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-500">
              Simulated Input
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                latestReading?.simulatedInput >= settings.potDangerThreshold
                  ? 'bg-red-500'
                  : latestReading?.simulatedInput >= settings.potWarningThreshold
                  ? 'bg-amber-500'
                  : 'bg-teal-500'
              }`}
              style={{ width: `${potPercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Potentiometer (not a real flow sensor)
          </p>
        </Link>

        {/* Temperature */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Temperature
            </span>
            <div className="p-2 rounded-lg bg-slate-500/10 text-slate-400">
              <Thermometer className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-400">
            {latestReading?.temperature != null ? `${latestReading.temperature} °C` : 'Not Connected'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            DHT11 sensor is not yet added to the Arduino sketch.
          </p>
        </div>

        {/* Humidity */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Humidity
            </span>
            <div className="p-2 rounded-lg bg-slate-500/10 text-slate-400">
              <Droplets className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-400">
            {latestReading?.humidity != null ? `${latestReading.humidity} %` : 'Not Connected'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            DHT11 testing is pending; shows null until wired.
          </p>
        </div>

        {/* Quick Navigation Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 flex flex-col justify-between">
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
            Quick Actions
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/live"
              className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-cyan-500/15 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Activity className="w-3.5 h-3.5 text-cyan-500" /> Live Charts
            </Link>
            <Link
              to="/analytics"
              className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-cyan-500/15 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5 text-cyan-500" /> Analytics
            </Link>
            <Link
              to="/alerts"
              className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-cyan-500/15 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <BellRing className="w-3.5 h-3.5 text-cyan-500" /> Alerts
            </Link>
            <Link
              to="/settings"
              className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-cyan-500/15 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-cyan-500" /> Thresholds
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Trend Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Water Level History
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lower cm means water is closer to the sensor
              </p>
            </div>
            <Link to="/live" className="text-xs text-cyan-500 hover:underline flex items-center gap-1">
              More <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                <ReferenceLine y={settings.waterWarningThreshold} stroke="#f59e0b" strokeDasharray="4 4" />
                <ReferenceLine y={settings.waterDangerThreshold} stroke="#ef4444" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="waterDistance"
                  name="Water Gap (cm)"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fill="url(#waterGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Rain & Flow History
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                HW-481 rain sensor & simulated flow knob
              </p>
            </div>
            <Link to="/analytics" className="text-xs text-cyan-500 hover:underline flex items-center gap-1">
              Analytics <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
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
                <Line
                  type="monotone"
                  dataKey="rainValue"
                  name="Rain Sensor"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="simulatedInput"
                  name="Simulated Flow"
                  stroke="#14b8a6"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 4. Hardware Modules & Recent Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Main Hardware Modules
            </h3>
            <Link to="/devices" className="text-xs text-cyan-500 hover:underline">
              View all 12
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {coreModules.map((dev) => {
              const Icon = dev.id === 'arduino-nano' ? Cpu : dev.id === 'esp8266' ? Wifi : Smartphone;
              const isProto = dev.connectionStatus === 'PROTOTYPE_LOCAL';
              return (
                <div
                  key={dev.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Icon className={`w-4 h-4 ${isProto ? 'text-cyan-500' : 'text-amber-500'}`} />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {dev.name}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {dev.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Alerts</h3>
            <Link to="/alerts" className="text-xs text-cyan-500 hover:underline">
              Open Alerts
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <StatusBadge status={alert.severity} size="sm" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {alert.sensor}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {alert.description}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-400 shrink-0">
                  {formatShortTime(alert.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
