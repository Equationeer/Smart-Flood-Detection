import React from 'react';
import { Radio } from 'lucide-react';

/**
 * Animated Ultrasonic Water-Level Tank Visualizer.
 * Smaller waterDistance (cm) = higher water level closer to the top-mounted HC-SR04 sensor.
 */
export default function WaterLevelVisualizer({
  waterDistance,
  warningThreshold = 30,
  dangerThreshold = 15,
  floodStatus = 'NORMAL',
  maxDepth = 60,
}) {
  const hasReading =
    waterDistance !== null && waterDistance !== undefined && !Number.isNaN(Number(waterDistance));
  const clampedDist = hasReading ? Math.max(0, Math.min(maxDepth, Number(waterDistance))) : maxDepth;

  const fillPercent = hasReading
    ? Math.max(8, Math.min(92, ((maxDepth - clampedDist) / maxDepth) * 100))
    : 0;

  const warnTopPct = Math.max(5, Math.min(95, (warningThreshold / maxDepth) * 100));
  const dangerTopPct = Math.max(5, Math.min(95, (dangerThreshold / maxDepth) * 100));

  const palette = {
    NORMAL: {
      water: '#06b6d4',
      waterLight: '#22d3ee',
      waterDark: '#0e7490',
      badge: 'text-emerald-500 bg-emerald-500/15 border-emerald-500/30',
      label: 'Water Level Safe',
    },
    WARNING: {
      water: '#f59e0b',
      waterLight: '#fbbf24',
      waterDark: '#b45309',
      badge: 'text-amber-500 bg-amber-500/15 border-amber-500/30',
      label: 'Water Rising',
    },
    DANGER: {
      water: '#ef4444',
      waterLight: '#f87171',
      waterDark: '#991b1b',
      badge: 'text-red-500 bg-red-500/20 border-red-500/40',
      label: 'Critical Flood Level',
    },
  }[floodStatus] || {
    water: '#06b6d4',
    waterLight: '#22d3ee',
    waterDark: '#0e7490',
    badge: 'text-emerald-500 bg-emerald-500/15 border-emerald-500/30',
    label: 'Water Level Safe',
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 flex flex-col justify-between shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Live Water Tank</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{palette.label}</p>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${palette.badge}`}>
          {hasReading ? `${clampedDist} cm gap` : 'No Data'}
        </span>
      </div>

      {/* Animated Tank */}
      <div className="relative h-60 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-950 overflow-hidden">
        {/* Top Sensor + Sonar Pulse */}
        <div className="absolute top-0 inset-x-0 z-20 flex flex-col items-center pt-2 pointer-events-none">
          <div className="relative px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold text-cyan-300 flex items-center gap-1.5 shadow-md">
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            Sensor at Top (0 cm)
          </div>
          {hasReading && (
            <div className="relative mt-1 flex items-center justify-center">
              <span className="w-4 h-4 rounded-full border border-cyan-400/70 animate-sonar" />
            </div>
          )}
        </div>

        {/* Danger Line */}
        <div
          className="absolute inset-x-0 z-20 border-t-2 border-dashed border-red-500/80 flex justify-end pr-2 pointer-events-none"
          style={{ top: `${dangerTopPct}%` }}
        >
          <span className="-mt-3 px-2 py-0.5 rounded bg-red-600 text-[10px] font-bold text-white shadow-xs">
            Danger ≤ {dangerThreshold} cm
          </span>
        </div>

        {/* Warning Line */}
        <div
          className="absolute inset-x-0 z-20 border-t-2 border-dashed border-amber-500/80 flex justify-end pr-2 pointer-events-none"
          style={{ top: `${warnTopPct}%` }}
        >
          <span className="-mt-3 px-2 py-0.5 rounded bg-amber-500 text-[10px] font-bold text-slate-950 shadow-xs">
            Warning ≤ {warningThreshold} cm
          </span>
        </div>

        {/* Continuous Animated Double-Wave Water */}
        <div
          className="absolute bottom-0 inset-x-0 z-10 transition-all duration-700 ease-out"
          style={{ height: `${fillPercent}%` }}
        >
          {/* Back Wave */}
          <div className="absolute -top-4 left-0 w-[200%] h-5 overflow-hidden opacity-60 animate-wave-slow">
            <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="w-full h-full">
              <path
                d="M0,30 C150,55 300,5 450,30 C600,55 750,5 900,30 C1050,55 1125,15 1200,30 L1200,60 L0,60 Z"
                fill={palette.waterLight}
              />
            </svg>
          </div>

          {/* Front Wave */}
          <div className="absolute -top-3.5 left-0 w-[200%] h-5 overflow-hidden animate-wave">
            <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="w-full h-full">
              <path
                d="M0,30 C150,5 300,55 450,30 C600,5 750,55 900,30 C1050,5 1125,45 1200,30 L1200,60 L0,60 Z"
                fill={palette.water}
              />
            </svg>
          </div>

          <div
            className="w-full h-full"
            style={{
              background: `linear-gradient(180deg, ${palette.water}dd 0%, ${palette.waterDark}f5 100%)`,
            }}
          />
        </div>

        {/* Clear Distance Readout */}
        <div className="absolute bottom-3 left-3 z-20 px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-xs border border-white/15">
          <div className="text-[11px] text-slate-300">Space Above Water</div>
          <div className="text-base font-bold font-mono text-white">
            {hasReading ? `${clampedDist} cm` : 'N/A'}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        As water rises, the gap to the top sensor gets smaller.
      </p>
    </div>
  );
}
