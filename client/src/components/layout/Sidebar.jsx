import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Activity,
  BarChart3,
  BellRing,
  Cpu,
  Settings,
  Waves,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/live', label: 'Live Monitoring', icon: Activity },
  { to: '/analytics', label: 'Flood Analytics', icon: BarChart3 },
  { to: '/alerts', label: 'Alert Management', icon: BellRing },
  { to: '/devices', label: 'Device Management', icon: Cpu },
  { to: '/settings', label: 'System Settings', icon: Settings },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { alerts } = useDashboard();
  const unackCount = alerts.filter((a) => !a.acknowledged).length;

  const navContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-500 shrink-0">
            <Waves className="w-5 h-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="leading-tight truncate">
              <div className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                FloodGuard IoT
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Smart Flood Monitor
              </div>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isAlerts = item.to === '/alerts';
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => isMobile && setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                }`
              }
              title={collapsed && !isMobile ? item.label : undefined}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {(!collapsed || isMobile) && (
                <span className="flex-1 truncate">{item.label}</span>
              )}
              {isAlerts && unackCount > 0 && (!collapsed || isMobile) && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-500 text-white">
                  {unackCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Hardware Architecture Footer */}
      {(!collapsed || isMobile) && (
        <div className="p-3 m-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
          <div className="font-semibold text-slate-700 dark:text-slate-300">Prototype Pipeline</div>
          <div>Arduino Nano → ESP8266 → Cloud</div>
          <div className="text-[10px] text-amber-500 dark:text-amber-400">
            Wi-Fi & GSM integration pending
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950 transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {navContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 z-50">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
