import React, { useState } from 'react';
import { Play, CheckCircle2, AlertTriangle, ShieldAlert, Sliders, ChevronDown, ChevronUp } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';

const PRESETS = [
  {
    key: 'AUTO',
    label: 'Auto Play',
    icon: Play,
    activeCls: 'bg-cyan-600 text-white border-cyan-500 shadow-sm shadow-cyan-500/30',
  },
  {
    key: 'NORMAL',
    label: 'Safe',
    icon: CheckCircle2,
    activeCls: 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-500/30',
  },
  {
    key: 'WARNING',
    label: 'Warning',
    icon: AlertTriangle,
    activeCls: 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm shadow-amber-500/30',
  },
  {
    key: 'DANGER',
    label: 'Flood Danger',
    icon: ShieldAlert,
    activeCls: 'bg-red-600 text-white border-red-500 shadow-sm shadow-red-500/30',
  },
];

export default function DemoScenarioBar() {
  const { mode, demoPreset, triggerDemoPreset, triggerDemoCustom, latestReading } = useDashboard();
  const [showSliders, setShowSliders] = useState(false);

  if (mode !== 'DEMO') return null;

  const currentWater = latestReading?.waterDistance ?? 40;
  const currentRain = latestReading?.rainValue ?? 750;
  const currentPot = latestReading?.simulatedInput ?? 300;

  return (
    <div className="rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-cyan-500/10 via-white to-teal-500/10 dark:from-cyan-950/40 dark:via-slate-900/90 dark:to-teal-950/40 p-4 space-y-3 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            Interactive Demo Controls
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Click a button or drag the sliders to see the dashboard react live
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => {
            const Icon = p.icon;
            const active = demoPreset === p.key;
            return (
              <button
                key={p.key}
                onClick={() => triggerDemoPreset(p.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                  active
                    ? p.activeCls
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-cyan-500/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {p.label}
              </button>
            );
          })}

          <button
            onClick={() => setShowSliders((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              showSliders || demoPreset === 'CUSTOM'
                ? 'bg-slate-800 text-cyan-300 border-cyan-500/40'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Custom Sliders
            {showSliders ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Live Sliders */}
      {showSliders && (
        <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/70 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-700 dark:text-slate-200">Water Gap (HC-SR04)</span>
              <span className="font-mono text-cyan-500">{currentWater} cm</span>
            </div>
            <input
              type="range"
              min="5"
              max="60"
              value={currentWater}
              onChange={(e) =>
                triggerDemoCustom({
                  waterDistance: Number(e.target.value),
                  rainValue: currentRain,
                  simulatedInput: currentPot,
                })
              }
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>5 cm (Flood!)</span>
              <span>60 cm (Safe)</span>
            </div>
          </div>

          <div className="bg-white/70 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-700 dark:text-slate-200">Rain Sensor (HW-481)</span>
              <span className="font-mono text-blue-500">
                {currentRain} ({currentRain < 500 ? 'Wet' : 'Dry'})
              </span>
            </div>
            <input
              type="range"
              min="200"
              max="900"
              step="10"
              value={currentRain}
              onChange={(e) =>
                triggerDemoCustom({
                  waterDistance: currentWater,
                  rainValue: Number(e.target.value),
                  simulatedInput: currentPot,
                })
              }
              className="w-full accent-blue-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>200 (Heavy Rain)</span>
              <span>900 (Dry)</span>
            </div>
          </div>

          <div className="bg-white/70 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-700 dark:text-slate-200">Simulated Flow (Knob)</span>
              <span className="font-mono text-teal-500">{currentPot} / 1023</span>
            </div>
            <input
              type="range"
              min="100"
              max="1000"
              step="10"
              value={currentPot}
              onChange={(e) =>
                triggerDemoCustom({
                  waterDistance: currentWater,
                  rainValue: currentRain,
                  simulatedInput: Number(e.target.value),
                })
              }
              className="w-full accent-teal-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>100 (Calm)</span>
              <span>1000 (Critical)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
