import React from 'react';
import { priorityMeta } from '@/lib/maintenance';

export default function PriorityBadge({ priority }) {
  const m = priorityMeta(priority);
  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium"
      style={{ background: `${m.color}1a`, color: m.color }}
    >
      <span className="w-1 h-1 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}