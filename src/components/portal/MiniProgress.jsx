import React, { useMemo } from 'react';

export default function MiniProgress({ tasks }) {
  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, pct, todo: total - done - inProgress };
  }, [tasks]);

  return (
    <div className="bg-foreground text-background rounded-2xl p-5 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-40 h-40 bg-brand/20 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
      <div className="relative">
        <div className="text-[10px] uppercase tracking-[0.15em] opacity-60 mb-2">Avancement</div>
        <div className="flex items-end gap-2 mb-3">
          <div className="font-serif text-5xl font-light leading-none">
            {stats.pct}
            <span className="text-2xl opacity-60">%</span>
          </div>
          <div className="text-[11px] opacity-70 mb-1.5">
            {stats.done}/{stats.total}
          </div>
        </div>
        <div className="h-1 bg-background/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand transition-[width] duration-700 ease-out"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
        <div className="flex gap-4 mt-3 text-[10px]">
          <div>
            <div className="opacity-60">En cours</div>
            <div className="font-mono text-sm mt-0.5">{stats.inProgress}</div>
          </div>
          <div>
            <div className="opacity-60">À faire</div>
            <div className="font-mono text-sm mt-0.5">{stats.todo}</div>
          </div>
          <div>
            <div className="opacity-60">Faits</div>
            <div className="font-mono text-sm mt-0.5">{stats.done}</div>
          </div>
        </div>
      </div>
    </div>
  );
}