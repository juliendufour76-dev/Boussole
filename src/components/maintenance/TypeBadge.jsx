import React from 'react';
import { typeMeta } from '@/lib/maintenance';

export default function TypeBadge({ type }) {
  const m = typeMeta(type);
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-muted text-muted-foreground">
      <span>{m.icon}</span>
      {m.label}
    </span>
  );
}