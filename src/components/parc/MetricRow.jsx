import React from 'react';

const DOTS = {
  ok: ['bg-success', 'correct'],
  bad: ['bg-destructive', 'problème'],
  warn: ['bg-warning', 'à surveiller'],
};

// Ligne clé / valeur. Une valeur absente s'affiche « Inconnu », jamais comme saine.
export function MetricRow({ label, value, tone = 'neutral' }) {
  const unknown = value === null || value === undefined || value === '';
  const dot = !unknown && DOTS[tone];
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-[13px]">
      <span className="text-muted-foreground">{label}</span>
      <span className={`inline-flex items-center gap-1.5 font-medium text-right ${unknown ? 'text-muted-foreground italic' : 'text-foreground'}`}>
        {dot && <span className={`w-2 h-2 rounded-full shrink-0 ${dot[0]}`} aria-hidden="true" />}
        {unknown ? 'Inconnu' : value}
        {dot && <span className="sr-only">({dot[1]})</span>}
      </span>
    </div>
  );
}

export function MetricSection({ icon: Icon, title, children }) {
  return (
    <div>
      <h4 className="flex items-center gap-2 mb-1 font-display text-xs font-semibold tracking-[0.08em] text-muted-foreground">
        <Icon className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> {title}
      </h4>
      <div className="divide-y divide-border/60">{children}</div>
    </div>
  );
}