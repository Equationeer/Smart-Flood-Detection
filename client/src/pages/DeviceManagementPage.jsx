import React, { useState } from 'react';
import { Cpu, Clock, AlertCircle, CheckCircle2, Wrench } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import { formatTimestamp } from '../utils/floodLogic';

const CONNECTION_BADGES = {
  PROTOTYPE_LOCAL: {
    label: 'Local Prototype',
    cls: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
  },
  VERIFICATION_PENDING: {
    label: 'Verification Pending',
    cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  },
  CONFIG_REQUIRED: {
    label: 'Config Required',
    cls: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30',
  },
  NOT_INTEGRATED: {
    label: 'Not Integrated',
    cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
  },
  NOT_VERIFIED: {
    label: 'Not Verified',
    cls: 'bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/30',
  },
};

export default function DeviceManagementPage() {
  const { devices, cloudStatus } = useDashboard();
  const [filter, setFilter] = useState('ALL');

  const filteredDevices = devices.filter((d) => {
    if (filter === 'IN_SKETCH') return d.inCurrentSketch;
    if (filter === 'PENDING') return !d.inCurrentSketch;
    return true;
  });

  const inSketchCount = devices.filter((d) => d.inCurrentSketch).length;
  const pendingCount = devices.filter((d) => !d.inCurrentSketch).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Device & Hardware Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Connectivity, integration status, and verification state of all 12 hardware components
          </p>
        </div>

        <div className="flex items-center rounded-lg p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {[
            { key: 'ALL', label: `All (${devices.length})` },
            { key: 'IN_SKETCH', label: `In Sketch (${inSketchCount})` },
            { key: 'PENDING', label: `Pending (${pendingCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filter === tab.key
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Honest Integration Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
        <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <strong>Hardware Verification Policy:</strong> Untested or unintegrated modules (DHT11,
          ESP8266, SIM800L, and status LEDs) are explicitly marked as pending or not verified. Cloud
          platform ({cloudStatus.provider}) is{' '}
          <strong>{cloudStatus.configured ? 'configured' : 'not yet configured'}</strong>.
        </div>
      </div>

      {/* Device Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredDevices.map((device) => {
          const badge = CONNECTION_BADGES[device.connectionStatus] || CONNECTION_BADGES.NOT_VERIFIED;
          return (
            <div
              key={device.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-cyan-500">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {device.name}
                      </h3>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {device.type}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950/60 p-3 rounded-lg border border-slate-200/70 dark:border-slate-800">
                  {device.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium">
                  {device.inCurrentSketch ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500" />
                  ) : (
                    <Wrench className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  {device.integrationStatus}
                </span>

                <span className="inline-flex items-center gap-1 font-mono">
                  <Clock className="w-3 h-3" />
                  {device.lastCommunication ? formatTimestamp(device.lastCommunication) : 'No comm yet'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
