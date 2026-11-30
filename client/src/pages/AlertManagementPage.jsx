import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Search,
  Check,
  CheckCheck,
  Volume2,
  VolumeX,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import { formatTimestamp } from '../utils/floodLogic';

export default function AlertManagementPage() {
  const { alerts, handleAcknowledgeAlert } = useDashboard();

  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sensorFilter, setSensorFilter] = useState('ALL');
  const [ackFilter, setAckFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const sensorOptions = useMemo(() => {
    const set = new Set(alerts.map((a) => a.sensor));
    return Array.from(set);
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
      if (sensorFilter !== 'ALL' && a.sensor !== sensorFilter) return false;
      if (ackFilter === 'ACK' && !a.acknowledged) return false;
      if (ackFilter === 'UNACK' && a.acknowledged) return false;
      if (dateFilter) {
        const alertDate = new Date(a.timestamp).toISOString().slice(0, 10);
        if (alertDate !== dateFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          a.id.toLowerCase().includes(q) ||
          a.sensor.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [alerts, severityFilter, sensorFilter, ackFilter, dateFilter, searchQuery]);

  const unackIds = filteredAlerts.filter((a) => !a.acknowledged).map((a) => a.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Alert Management</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Monitor, filter, and acknowledge flood detection alerts
          </p>
        </div>

        {unackIds.length > 0 && (
          <button
            onClick={() => handleAcknowledgeAlert(unackIds)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
          >
            <CheckCheck className="w-4 h-4" />
            Acknowledge Filtered ({unackIds.length})
          </button>
        )}
      </div>

      {/* Buzzer & GSM Policy Notice */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-red-500/25 bg-red-500/5 p-4 flex items-start gap-3">
          <Volume2 className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-white block mb-0.5">
              Buzzer Activation Rule
            </strong>
            The hardware buzzer activates <strong>ONLY in DANGER</strong> state. It remains silent during NORMAL and WARNING conditions.
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-white block mb-0.5">
              SIM800L GSM SMS Status
            </strong>
            GSM SMS alerts are disabled because SIM800L integration is pending verification and has not been tested.
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search alerts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none focus:border-cyan-500"
          />
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
          aria-label="Filter by severity"
        >
          <option value="ALL">All Severities</option>
          <option value="DANGER">Danger</option>
          <option value="WARNING">Warning</option>
          <option value="NORMAL">Normal</option>
        </select>

        <select
          value={sensorFilter}
          onChange={(e) => setSensorFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
          aria-label="Filter by sensor"
        >
          <option value="ALL">All Sensors</option>
          {sensorOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={ackFilter}
          onChange={(e) => setAckFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
          aria-label="Filter by acknowledgement"
        >
          <option value="ALL">All Statuses</option>
          <option value="UNACK">Unacknowledged</option>
          <option value="ACK">Acknowledged</option>
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
          aria-label="Filter by date"
        />
      </div>

      {/* Alert List */}
      {filteredAlerts.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title="No alerts match your filters"
          description="Try clearing the search query or adjusting the severity, sensor, or date filters."
        />
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => {
            const isDanger = alert.severity === 'DANGER';
            return (
              <div
                key={alert.id}
                className={`rounded-xl border p-4 transition-all ${
                  isDanger && !alert.acknowledged
                    ? 'border-red-500/50 bg-red-500/10'
                    : isDanger
                    ? 'border-red-500/25 bg-white dark:bg-slate-900/80'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={alert.severity} size="sm" />
                      <span className="text-xs font-mono text-slate-400">{alert.id}</span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {alert.sensor}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {alert.buzzerTriggered ? (
                          <>
                            <Volume2 className="w-3 h-3 text-red-500" /> Buzzer Triggered
                          </>
                        ) : (
                          <>
                            <VolumeX className="w-3 h-3 text-slate-400" /> Buzzer Silent
                          </>
                        )}
                      </span>
                      {isDanger && !alert.acknowledged && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-500">
                          <ShieldAlert className="w-3.5 h-3.5" /> Action Required
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-200">
                      {alert.description}
                    </p>

                    <div className="text-[11px] font-mono text-slate-400">
                      {formatTimestamp(alert.timestamp)} • Source: {alert.dataSource}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {alert.acknowledged ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-semibold">
                        <Check className="w-3.5 h-3.5" />
                        Acknowledged
                      </span>
                    ) : (
                      <button
                        onClick={() => handleAcknowledgeAlert(alert.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
