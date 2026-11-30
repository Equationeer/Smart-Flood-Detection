import React, { useState, useEffect } from 'react';
import { Menu, Sun, Moon, Wifi, WifiOff, RefreshCw, Radio } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { formatTimestamp } from '../../utils/floodLogic';

export default function Header({ onOpenMobileNav }) {
  const {
    theme,
    toggleTheme,
    mode,
    switchMode,
    cloudStatus,
    lastSyncTime,
    isStale,
    refreshLatest,
    error,
  } = useDashboard();

  const [now, setNow] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await refreshLatest(mode);
    setRefreshing(false);
  };

  const isLiveConnected = mode === 'LIVE' && cloudStatus.configured && !error;

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-3">
      {/* Left: Mobile Menu + Project Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
            Smart Flood Detection & Alert System
          </h1>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-mono">
              {now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} •{' '}
              {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            <span className="hidden md:inline">•</span>
            <span className="hidden md:inline truncate">
              Last sync: {lastSyncTime ? formatTimestamp(lastSyncTime) : 'Pending'}
            </span>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Connection Indicator */}
        <div
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            mode === 'DEMO'
              ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-600 dark:text-cyan-300'
              : isLiveConnected
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-300'
          }`}
          title={
            mode === 'DEMO'
              ? 'Running on Demo Simulator'
              : isLiveConnected
              ? `Connected to ${cloudStatus.provider}`
              : 'Cloud telemetry disconnected or unconfigured'
          }
        >
          {mode === 'DEMO' ? (
            <Radio className="w-3.5 h-3.5" />
          ) : isLiveConnected ? (
            <Wifi className="w-3.5 h-3.5" />
          ) : (
            <WifiOff className="w-3.5 h-3.5" />
          )}
          <span>
            {mode === 'DEMO'
              ? 'Demo Stream'
              : isLiveConnected
              ? `${cloudStatus.provider} Live`
              : 'Cloud Offline'}
          </span>
        </div>

        {/* Live / Demo Mode Selector */}
        <div className="flex items-center rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => switchMode('DEMO')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              mode === 'DEMO'
                ? 'bg-cyan-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            DEMO
          </button>
          <button
            onClick={() => switchMode('LIVE')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              mode === 'LIVE'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            LIVE
          </button>
        </div>

        {/* Refresh Button */}
        <button
          onClick={handleManualRefresh}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Refresh telemetry"
          aria-label="Refresh telemetry"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-cyan-500' : ''}`} />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
