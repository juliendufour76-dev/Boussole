import React from 'react';
import { cn } from '@/lib/utils';

export default function BentoTile({
  icon: Icon,
  label,
  count,
  onClick,
  className,
  variant = 'default',
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'group relative flex flex-col justify-between p-4 rounded-2xl border text-left transition-all hover:shadow-sm hover:-translate-y-0.5',
        variant === 'default' && 'bg-card border-border hover:border-foreground/30',
        variant === 'accent' && 'bg-accent border-transparent hover:bg-accent/80',
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="w-9 h-9 rounded-xl bg-background border border-border flex items-center justify-center text-foreground">
          {Icon && <Icon className="w-4 h-4" />}
        </div>
        {count !== undefined && count !== null && (
          <span className="text-[11px] font-mono text-muted-foreground">{count}</span>
        )}
      </div>
      <div className="mt-6">
        <div className="font-serif text-base text-foreground leading-tight">{label}</div>
        <div className="text-[11px] text-muted-foreground mt-0.5 group-hover:text-foreground transition">
          Ouvrir →
        </div>
      </div>
    </button>
  );
}