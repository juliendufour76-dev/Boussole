import React from 'react';
import { statusMeta } from '@/lib/maintenance';

export default function StatusBadge({ status, className = '' }) {
  const m = statusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider ${className}`}
      style={{ background: `${m.color}22`, color: m.color }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.color }} />
      {m.short}
    </span>
  );
}