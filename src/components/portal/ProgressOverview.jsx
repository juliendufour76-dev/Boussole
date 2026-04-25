import React, { useMemo } from 'react';

export default function ProgressOverview({ tasks }) {
  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, pct };
  }, [tasks]);

  if (stats.total === 0) return null;

  return (
    <div className="bg-foreground text-background rounded-3xl p-8 md:p-10 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-brand/20 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
      <div className="relative">
        <div className="text-xs uppercase tracking-[0.15em] opacity-60 mb-4">Avancement</div>
        <div className="flex items-end gap-3 mb-8">
          <div className="font-serif text-7xl md:text-8xl font-light leading-none">
            {stats.pct}
            <span className="text-3xl opacity-60">%</span>
          </div>
          <div className="text-sm opacity-70 mb-3">
            {stats.done} terminée{stats.done > 1 ? 's' : ''} sur {stats.total}
          </div>
        </div>
        <div className="h-1 bg-background/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand transition-[width] duration-700 ease-out"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
        <div className="flex gap-6 mt-6 text-xs">
          <div>
            <div className="opacity-60">En cours</div>
            <div className="font-mono text-base mt-1">{stats.inProgress}</div>
          </div>
          <div>
            <div className="opacity-60">À faire</div>
            <div className="font-mono text-base mt-1">{stats.total - stats.done - stats.inProgress}</div>
          </div>
          <div>
            <div className="opacity-60">Terminées</div>
            <div className="font-mono text-base mt-1">{stats.done}</div>
          </div>
        </div>
      </div>
    </div>
  );
}