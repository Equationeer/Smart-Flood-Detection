import React from 'react';
import { Cpu, Wifi, Cloud, MonitorCheck, ArrowRight } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';

export default function ArchitecturePipeline() {
  const { mode, cloudStatus } = useDashboard();

  const nodes = [
    {
      title: 'Arduino Nano',
      sub: 'HC-SR04, HW-481, Pot, LCD, Buzzer',
      status: 'Prototype Sketch',
      badgeCls: 'bg-cyan-500/15 text-cyan-500',
      icon: Cpu,
    },
    {
      title: 'ESP8266 Wi-Fi',
      sub: 'Serial-to-Wi-Fi Uplink',
      status: 'Pending Verification',
      badgeCls: 'bg-amber-500/15 text-amber-500',
      icon: Wifi,
    },
    {
      title: `${cloudStatus.provider} Cloud`,
      sub: 'IoT Telemetry Broker',
      status: cloudStatus.configured ? 'Configured' : 'Not Configured',
      badgeCls: cloudStatus.configured
        ? 'bg-emerald-500/15 text-emerald-500'
        : 'bg-slate-500/15 text-slate-400',
      icon: Cloud,
    },
    {
      title: 'FloodGuard UI',
      sub: mode === 'DEMO' ? 'Demo Simulator Active' : 'Live Telemetry View',
      status: mode === 'DEMO' ? 'DEMO MODE' : 'LIVE MODE',
      badgeCls:
        mode === 'DEMO'
          ? 'bg-cyan-500/15 text-cyan-500'
          : 'bg-emerald-500/15 text-emerald-500',
      icon: MonitorCheck,
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            IoT Telemetry Architecture
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            End-to-end signal path from hardware prototype to web control center
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
        {nodes.map((node, idx) => {
          const Icon = node.icon;
          return (
            <div key={node.title} className="flex items-center gap-2">
              <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-500">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${node.badgeCls}`}>
                    {node.status}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">{node.title}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {node.sub}
                </div>
              </div>
              {idx < nodes.length - 1 && (
                <ArrowRight className="hidden md:block w-4 h-4 text-slate-400 shrink-0" />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
