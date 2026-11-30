import React from 'react';
import { CheckCircle2, AlertTriangle, ShieldAlert, Info, X } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';

const TOAST_STYLES = {
  success: {
    border: 'border-emerald-500/40 bg-white dark:bg-slate-900',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />,
  },
  warning: {
    border: 'border-amber-500/40 bg-white dark:bg-slate-900',
    icon: <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />,
  },
  danger: {
    border: 'border-red-500/50 bg-white dark:bg-slate-900',
    icon: <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />,
  },
  info: {
    border: 'border-cyan-500/40 bg-white dark:bg-slate-900',
    icon: <Info className="w-4 h-4 text-cyan-500 shrink-0" />,
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useDashboard();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${style.border} p-3.5 shadow-lg transition-all duration-200`}
          >
            <div className="mt-0.5">{style.icon}</div>
            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 flex-1 leading-snug">
              {toast.message}
            </p>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
