import React from 'react';
import { Check, ChevronRight, Calendar, Bell } from 'lucide-react';
import { formatDateRange, daysUntil } from '@/lib/clientPortal';
import { cn } from '@/lib/utils';
import { DateEditor, AssigneeEditor } from './TaskInlineEditor';

export default function TaskRow({ task, onToggle, onOpen, onSave }) {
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

  const stop = (e) => e.stopPropagation();

  return (
    <div
      className={cn(
        'group flex items-center gap-3 pl-7 pr-3 py-3 hover:bg-muted/40 transition-colors border-b border-border/60 last:border-b-0',
        done && 'opacity-60'
      )}
    >
      <button
        onClick={() => onToggle(task)}
        className={cn(
          'shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all',
          done
            ? 'bg-brand border-brand'
            : 'border-muted-foreground/40 hover:border-brand hover:bg-brand/10'
        )}
        aria-label="Marquer comme terminé"
      >
        {done && <Check className="w-3 h-3 text-brand-foreground" strokeWidth={3} />}
      </button>

      <div className="flex-1 min-w-0">
        <div className={cn('font-medium text-foreground truncate', done && 'line-through')}>
          {task.title}
        </div>
      </div>

      {/* Date — inline editable */}
      <div onClick={stop}>
        <DateEditor task={task} onSave={onSave}>
          <button
            className={cn(
              'flex items-center gap-1.5 text-xs px-2.5 h-7 rounded-full border border-transparent hover:border-border transition-colors',
              !task.due_date && 'text-muted-foreground/60 hover:text-foreground',
              task.due_date && overdue && 'bg-destructive/10 text-destructive',
              task.due_date && soon && !overdue && 'bg-gold/15 text-foreground',
              task.due_date && !overdue && !soon && 'bg-muted text-muted-foreground'
            )}
          >
            <Calendar className="w-3 h-3" />
            <span className="hidden sm:inline">
              {task.due_date ? formatDateRange(task.start_date, task.due_date) : 'Date'}
            </span>
          </button>
        </DateEditor>
      </div>

      {/* Assignee — inline editable */}
      <div onClick={stop}>
        <AssigneeEditor task={task} onSave={onSave}>
          <button
            className="flex items-center gap-2 px-1.5 h-7 rounded-full hover:bg-muted transition-colors"
            title={task.assignee_name || 'Assigner'}
          >
            {task.assignee_avatar_url ? (
              <img
                src={task.assignee_avatar_url}
                alt={task.assignee_name}
                className="w-6 h-6 rounded-full object-cover"
              />
            ) : task.assignee_name ? (
              <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground text-[10px] font-medium flex items-center justify-center">
                {initials}
              </span>
            ) : (
              <span className="w-6 h-6 rounded-full border-2 border-dashed border-muted-foreground/40 text-muted-foreground/60 text-[10px] flex items-center justify-center">
                +
              </span>
            )}
            {task.notify_assignee && task.assignee_email && (
              <Bell className="w-3 h-3 text-brand" />
            )}
          </button>
        </AssigneeEditor>
      </div>

      <button
        onClick={() => onOpen(task)}
        className="shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 px-2 py-1 rounded-md hover:bg-muted transition-colors opacity-0 group-hover:opacity-100"
      >
        <ChevronRight className="w-3 h-3" />
      </button>
    </div>
  );
}