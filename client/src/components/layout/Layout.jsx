import React, { useState } from 'react';
import { AlertTriangle, Radio, CloudOff } from 'lucide-react';
import Sidebar from './Sidebar';
import Header from './Header';
import ToastContainer from '../common/ToastContainer';
import { useDashboard } from '../../context/DashboardContext';

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { mode, isStale, error, cloudStatus, switchMode } = useDashboard();

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenMobileNav={() => setMobileOpen(true)} />

        {/* Prominent Mode & Data Integrity Banner */}
        {mode === 'DEMO' ? (
          <div className="bg-cyan-500/10 border-b border-cyan-500/20 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-cyan-700 dark:text-cyan-300">
              <Radio className="w-4 h-4 shrink-0" />
              <span>
                <strong>DEMO MODE ACTIVE:</strong> Displaying clearly labelled sample telemetry. Unavailable hardware sensors (DHT11) report <code className="font-mono">null</code>.
              </span>
            </div>
            <span className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
              Cloud ({cloudStatus.provider}): {cloudStatus.configured ? 'Configured' : 'Not Configured'}
            </span>
          </div>
        ) : (
          (error || !cloudStatus.configured || isStale) && (
            <div className="bg-amber-500/10 border-b border-amber-500/25 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-700 dark:text-amber-300">
              <div className="flex items-center gap-2">
                {error || !cloudStatus.configured ? (
                  <CloudOff className="w-4 h-4 shrink-0 text-red-500" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {error
                    ? `LIVE MODE ERROR: ${error}`
                    : !cloudStatus.configured
                    ? `LIVE MODE: ${cloudStatus.provider} credentials are not configured in .env.`
                    : 'STALE DATA WARNING: Last cloud synchronization was more than 45 seconds ago.'}
                </span>
              </div>
              <button
                onClick={() => switchMode('DEMO')}
                className="px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 font-semibold transition-colors"
              >
                Switch to Demo Mode
              </button>
            </div>
          )
        )}

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>

      <ToastContainer />
    </div>
  );
}
