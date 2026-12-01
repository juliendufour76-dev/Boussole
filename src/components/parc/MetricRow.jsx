import React from 'react';

const DOTS = {
  ok: 'bg-success',
  bad: 'bg-destructive',
  warn: 'bg-warning',
};

// Ligne clé / valeur. Une valeur absente s'affiche « Inconnu », jamais comme saine.
export function MetricRow({ label, value, tone = 'neutral' }) {
  const unknown = value === null || value === undefined || value === '';
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-[13px]">
      <span className="text-muted-foreground">{label}</span>
      <span className={`inline-flex items-center gap-1.5 font-medium text-right ${unknown ? 'text-muted-foreground/60 italic' : 'text-foreground'}`}>
        {!unknown && DOTS[tone] && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOTS[tone]}`} />}
        {unknown ? 'Inconnu' : value}
      </span>
    </div>
  );
}

export function MetricSection({ icon: Icon, title, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-1 font-display text-[11px] font-medium tracking-[0.1em] text-muted-foreground/70">
        <Icon className="w-3.5 h-3.5 text-primary" /> {title}
      </div>
      <div className="divide-y divide-border/60">{children}</div>
    </div>
  );
}