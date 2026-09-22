import React from 'react';
import { recetteTypeMeta, recetteStatusMeta } from '@/lib/recettage';

export function RecetteTypeBadge({ type }) {
  const m = recetteTypeMeta(type);
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-muted text-muted-foreground">
      <span>{m.icon}</span>
      {m.label}
    </span>
  );
}

export function RecetteStatusBadge({ status, className = '' }) {
  const m = recetteStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider ${className}`}
      style={{ background: `${m.color}22`, color: m.color }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}