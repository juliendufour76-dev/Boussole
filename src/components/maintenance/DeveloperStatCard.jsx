import React from 'react';
import { formatMinutes } from '@/lib/ticketTime';

const initials = (name = '') => name.split(/[\s.@]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

export default function DeveloperStatCard({ dev, maxDone }) {
  const avg = dev.done ? dev.minutes / dev.done : 0;
  const pct = maxDone ? Math.round((dev.done / maxDone) * 100) : 0;
  return (
    <div className="min-w-[220px] flex-1 rounded-2xl border border-border/60 bg-card p-4">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="w-8 h-8 rounded-full bg-foreground text-background text-[11px] font-semibold flex items-center justify-center shrink-0">
          {initials(dev.name) || '?'}
        </span>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-foreground truncate">{dev.name}</div>
          <div className="text-[11px] text-muted-foreground">{dev.active} en cours</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Metric label="Terminés" value={dev.done} />
        <Metric label="Temps total" value={formatMinutes(dev.minutes)} />
        <Metric label="Moyenne" value={dev.done ? formatMinutes(avg) : '—'} />
      </div>
      <div className="mt-4 h-1.5 rounded-full bg-muted overflow-hidden" role="img" aria-label={`${pct} % du meilleur volume de l'équipe`}>
        <div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="min-w-0">
      <div className="font-display text-lg font-semibold text-foreground tabular-nums truncate">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}