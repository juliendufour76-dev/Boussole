import React from 'react';

const TONES = {
  ok: 'text-green-600',
  bad: 'text-red-600',
  warn: 'text-amber-600',
  neutral: 'text-foreground',
};

// Ligne clé / valeur. Une valeur absente s'affiche « Inconnu », jamais comme saine.
export function MetricRow({ label, value, tone = 'neutral' }) {
  const unknown = value === null || value === undefined || value === '';
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-medium text-right ${unknown ? 'text-muted-foreground italic' : TONES[tone]}`}>
        {unknown ? 'Inconnu' : value}
      </span>
    </div>
  );
}

export function MetricSection({ icon: Icon, title, children }) {
  return (
    <div className="rounded-2xl border border-border/60 p-3.5">
      <div className="flex items-center gap-2 mb-1 text-[11px] uppercase tracking-[0.15em] text-muted-foreground">
        <Icon className="w-3.5 h-3.5 text-primary" /> {title}
      </div>
      <div className="divide-y divide-border/50">{children}</div>
    </div>
  );
}