import React from 'react';
import { Check, ChevronRight, Calendar } from 'lucide-react';
import { formatDateRange, daysUntil } from '@/lib/clientPortal';
import { cn } from '@/lib/utils';

export default function TaskRow({ task, onToggle, onOpen }) {
  const done = task.status === 'done';
  const dueIn = daysUntil(task.due_date);
  const overdue = !done && dueIn !== null && dueIn < 0;
  const soon = !done && dueIn !== null && dueIn >= 0 && dueIn <= 3;

  const initials = (task.assignee_name || '?')
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className={cn(
        "group flex items-center gap-4 pl-7 pr-5 py-4 hover:bg-muted/40 transition-colors border-b border-border/60 last:border-b-0",
        done && "opacity-60"
      )}
    >
      <button
        onClick={() => onToggle(task)}
        className={cn(
          "shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all",
          done
            ? "bg-brand border-brand"
            : "border-muted-foreground/40 hover:border-brand hover:bg-brand/10"
        )}
        aria-label="Marquer comme terminé"
      >
        {done && <Check className="w-3 h-3 text-brand-foreground" strokeWidth={3} />}
      </button>

      <div className="flex-1 min-w-0">
        <div className={cn("font-medium text-foreground truncate", done && "line-through")}>
          {task.title}
        </div>
        {task.section && (
          <div className="text-xs text-muted-foreground mt-0.5">{task.section}</div>
        )}
      </div>

      {(task.start_date || task.due_date) && (
        <div
          className={cn(
            "hidden md:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full",
            overdue
              ? "bg-destructive/10 text-destructive"
              : soon
              ? "bg-gold/15 text-foreground"
              : "bg-muted text-muted-foreground"
          )}
        >
          <Calendar className="w-3 h-3" />
          {formatDateRange(task.start_date, task.due_date)}
        </div>
      )}

      {task.assignee_name && (
        <div className="hidden sm:flex items-center gap-2">
          {task.assignee_avatar_url ? (
            <img
              src={task.assignee_avatar_url}
              alt={task.assignee_name}
              className="w-7 h-7 rounded-full object-cover ring-2 ring-background"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-secondary text-secondary-foreground text-[10px] font-medium flex items-center justify-center ring-2 ring-background">
              {initials}
            </div>
          )}
        </div>
      )}

      <button
        onClick={() => onOpen(task)}
        className="shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 px-2 py-1 rounded-md hover:bg-muted transition-colors"
      >
        En savoir +
        <ChevronRight className="w-3 h-3" />
      </button>
    </div>
  );
}