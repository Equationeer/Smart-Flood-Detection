import React from 'react';

export function SkeletonCard({ className = '' }) {
  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 animate-pulse ${className}`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="h-3.5 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-8 w-8 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      </div>
      <div className="h-7 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-2" />
      <div className="h-3 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
    </div>
  );
}

export function SkeletonChart({ height = 'h-64' }) {
  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 animate-pulse ${height} flex flex-col justify-between`}
    >
      <div className="h-4 w-44 bg-slate-200 dark:bg-slate-800 rounded" />
      <div className="flex items-end gap-2 h-40 pt-4">
        {[45, 70, 55, 85, 65, 90, 50, 75, 60, 80].map((h, idx) => (
          <div
            key={idx}
            style={{ height: `${h}%` }}
            className="flex-1 bg-slate-200 dark:bg-slate-800/80 rounded-t"
          />
        ))}
      </div>
    </div>
  );
}
