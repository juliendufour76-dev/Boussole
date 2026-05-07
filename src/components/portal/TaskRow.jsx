import React from 'react';
import { Check, Calendar, Bell, Lock } from 'lucide-react';
import { formatDateRange, daysUntil } from '@/lib/clientPortal';
import { cn } from '@/lib/utils';
import { DateEditor, AssigneeEditor } from './TaskInlineEditor';
import { PriorityEditor, PriorityChip } from './PriorityEditor';
import { canToggleTask } from '@/lib/permissions';

export default function TaskRow({ task, onToggle, onOpen, onSave, isAdmin, identity, members = [] }) {
  const done = task.status === 'done';
  const dueIn = daysUntil(task.due_date);
  const overdue = !done && dueIn !== null && dueIn < 0;
  const soon = !done && dueIn !== null && dueIn >= 0 && dueIn <= 3;

  const canToggle = canToggleTask(task, identity, isAdmin);
  const canEditMeta = isAdmin;

  const initials = (task.assignee_name || '?')
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const stop = (e) => e.stopPropagation();

  return (
    <div
      onClick={() => onOpen(task)}
      className={cn(
        'group flex items-center gap-3 pl-7 pr-3 py-3 hover:bg-muted/40 transition-colors border-b border-border/60 last:border-b-0 cursor-pointer',
        done && 'opacity-60'
      )}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (canToggle) onToggle(task);
        }}
        disabled={!canToggle}
        title={
          !canToggle
            ? "Seul le responsable de cette tâche peut la valider"
            : 'Marquer comme terminé'
        }
        className={cn(
          'shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all',
          done
            ? 'bg-brand border-brand'
            : canToggle
              ? 'border-muted-foreground/40 hover:border-brand hover:bg-brand/10'
              : 'border-muted-foreground/20 cursor-not-allowed'
        )}
        aria-label="Marquer comme terminé"
      >
        {done && <Check className="w-3 h-3 text-brand-foreground" strokeWidth={3} />}
      </button>

      {/* Priority dot — always visible, clickable for admin */}
      <div onClick={stop} className="shrink-0">
        <PriorityEditor task={task} onSave={onSave} canEdit={canEditMeta}>
          <button
            className={cn(
              'w-5 h-5 rounded-full flex items-center justify-center transition-transform',
              canEditMeta && 'hover:scale-110 cursor-pointer',
              !canEditMeta && 'cursor-default'
            )}
            title={`Priorité : ${
              { low: 'faible', medium: 'moyenne', high: 'forte' }[task.priority || 'medium']
            }`}
          >
            <span
              className={cn(
                'w-2.5 h-2.5 rounded-full ring-2 ring-background',
                task.priority === 'high' && 'bg-red-500',
                task.priority === 'medium' && 'bg-amber-500',
                (task.priority === 'low' || !task.priority) && 'bg-emerald-500'
              )}
            />
          </button>
        </PriorityEditor>
      </div>

      <div className="flex-1 min-w-0">
        <div className={cn('font-medium text-foreground truncate', done && 'line-through')}>
          {task.title}
        </div>
      </div>

      {/* Date — inline editable for admin */}
      <div onClick={stop}>
        <DateEditor task={task} onSave={onSave} canEdit={canEditMeta}>
          <button
            disabled={!canEditMeta}
            className={cn(
              'flex items-center gap-1.5 text-xs px-2.5 h-7 rounded-full border border-transparent transition-colors',
              canEditMeta && 'hover:border-border',
              !task.due_date && 'text-muted-foreground/60',
              canEditMeta && !task.due_date && 'hover:text-foreground',
              task.due_date && overdue && 'bg-destructive/10 text-destructive',
              task.due_date && soon && !overdue && 'bg-gold/15 text-foreground',
              task.due_date && !overdue && !soon && 'bg-muted text-muted-foreground',
              !canEditMeta && 'cursor-default'
            )}
          >
            <Calendar className="w-3 h-3" />
            <span className="hidden sm:inline">
              {task.due_date ? formatDateRange(task.start_date, task.due_date) : 'Date'}
            </span>
          </button>
        </DateEditor>
      </div>

      {/* Assignee — inline editable for admin */}
      <div onClick={stop}>
        <AssigneeEditor task={task} onSave={onSave} canEdit={canEditMeta} members={members}>
          <button
            disabled={!canEditMeta}
            className={cn(
              'flex items-center gap-2 px-1.5 h-7 rounded-full transition-colors',
              canEditMeta && 'hover:bg-muted',
              !canEditMeta && 'cursor-default'
            )}
            title={task.assignee_name || (canEditMeta ? 'Assigner' : 'Non assignée')}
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
              <span
                className={cn(
                  'w-6 h-6 rounded-full border-2 border-dashed text-muted-foreground/60 text-[10px] flex items-center justify-center',
                  canEditMeta ? 'border-muted-foreground/40' : 'border-muted-foreground/20'
                )}
              >
                {canEditMeta ? '+' : <Lock className="w-3 h-3" />}
              </span>
            )}
            {task.notify_assignee && task.assignee_email && (
              <Bell className="w-3 h-3 text-brand" />
            )}
          </button>
        </AssigneeEditor>
      </div>
    </div>
  );
}

// Re-export for convenience
export { PriorityChip };