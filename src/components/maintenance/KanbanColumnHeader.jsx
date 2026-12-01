import React from 'react';

export default function KanbanColumnHeader({ column, count }) {
  return (
    <div className="flex items-center justify-between mb-3 px-1">
      <div className="flex items-center gap-2 min-w-0">
        <span aria-hidden className={`w-2 h-2 rounded-full ${column.dot}`} />
        <h2 className="text-sm font-semibold text-foreground">{column.label}</h2>
        <span className="text-[11px] text-muted-foreground truncate hidden lg:inline">{column.hint}</span>
      </div>
      <span className="min-w-6 h-6 px-2 rounded-full bg-muted text-[11px] font-semibold text-foreground flex items-center justify-center">
        {count}
      </span>
    </div>
  );
}