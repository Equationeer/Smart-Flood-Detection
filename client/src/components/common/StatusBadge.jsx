import React from 'react';
import { CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';

const STATUS_STYLES = {
  NORMAL: {
    bg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 dark:text-emerald-300 light:text-emerald-700',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
  },
  WARNING: {
    bg: 'bg-amber-500/15 border-amber-500/30 text-amber-500 dark:text-amber-300',
    dot: 'bg-amber-500',
    icon: AlertTriangle,
  },
  DANGER: {
    bg: 'bg-red-500/15 border-red-500/40 text-red-500 dark:text-red-300',
    dot: 'bg-red-500',
    icon: ShieldAlert,
  },
};

export default function StatusBadge({ status = 'NORMAL', size = 'sm', showIcon = true }) {
  const key = (status || 'NORMAL').toUpperCase();
  const cfg = STATUS_STYLES[key] || STATUS_STYLES.NORMAL;
  const Icon = cfg.icon;

  const sizeClass =
    size === 'lg'
      ? 'px-3.5 py-1.5 text-sm gap-2'
      : size === 'md'
      ? 'px-2.5 py-1 text-xs gap-1.5'
      : 'px-2 py-0.5 text-[11px] gap-1';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border ${cfg.bg} ${sizeClass} tracking-wide`}
    >
      {showIcon ? (
        <Icon className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      )}
      {key}
    </span>
  );
}
