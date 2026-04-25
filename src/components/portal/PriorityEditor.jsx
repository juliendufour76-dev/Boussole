import React, { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export const PRIORITY_META = {
  low: {
    label: 'Faible',
    dot: 'bg-emerald-500',
    chip: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    chipDark: 'dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  },
  medium: {
    label: 'Moyenne',
    dot: 'bg-amber-500',
    chip: 'bg-amber-50 text-amber-800 border-amber-200',
    chipDark: 'dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  },
  high: {
    label: 'Forte',
    dot: 'bg-red-500',
    chip: 'bg-red-50 text-red-700 border-red-200',
    chipDark: 'dark:bg-red-950/40 dark:text-red-300 dark:border-red-900',
  },
};

export function PriorityChip({ priority = 'medium', size = 'md', className }) {
  const m = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        size === 'sm' ? 'px-2 h-6 text-[11px]' : 'px-2.5 h-7 text-xs',
        m.chip,
        m.chipDark,
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', m.dot)} />
      {m.label}
    </span>
  );
}

export function PriorityEditor({ task, onSave, canEdit = true, children }) {
  const [open, setOpen] = useState(false);

  const select = async (p) => {
    setOpen(false);
    if (p !== task.priority) {
      await onSave?.(task, { priority: p }, { reason: 'updated' });
    }
  };

  if (!canEdit) {
    return <>{children}</>;
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        className="w-48 p-1.5"
        align="end"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1">
          Priorité
        </div>
        {Object.entries(PRIORITY_META).map(([key, m]) => (
          <button
            key={key}
            onClick={() => select(key)}
            className={cn(
              'w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm hover:bg-muted transition-colors',
              task.priority === key && 'bg-muted'
            )}
          >
            <span className={cn('w-2 h-2 rounded-full', m.dot)} />
            <span className="text-foreground">{m.label}</span>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}