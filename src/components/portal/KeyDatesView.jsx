import React, { useState } from 'react';
import { CalendarDays, GitCommitVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import KeyDatesTimeline from './KeyDatesTimeline';
import KeyDatesCalendar from './KeyDatesCalendar';

export default function KeyDatesView({ project, tasks, assigneeFilter, onOpenTask }) {
  const [mode, setMode] = useState('timeline');

  // Apply the same assignee filter as the tasks list
  const filteredTasks = tasks.filter((t) => {
    if (!assigneeFilter) return true;
    if (assigneeFilter === '__unassigned__') return !t.assignee_name;
    return t.assignee_name === assigneeFilter;
  });

  return (
    <div>
      <div className="flex items-end justify-between gap-4 mb-5 flex-wrap">
        <div>
          <h2 className="font-serif text-2xl text-foreground">Dates clés</h2>
          <p className="text-sm text-muted-foreground">
            {mode === 'timeline'
              ? 'Frise chronologique des jalons et tâches.'
              : 'Vue calendrier — cliquez sur une tâche pour voir le détail.'}
          </p>
        </div>
        <div className="inline-flex p-1 bg-muted rounded-full">
          <ToggleBtn
            active={mode === 'timeline'}
            onClick={() => setMode('timeline')}
            icon={GitCommitVertical}
            label="Frise"
          />
          <ToggleBtn
            active={mode === 'calendar'}
            onClick={() => setMode('calendar')}
            icon={CalendarDays}
            label="Calendrier"
          />
        </div>
      </div>

      {mode === 'timeline' ? (
        <KeyDatesTimeline project={project} tasks={filteredTasks} onOpenTask={onOpenTask} />
      ) : (
        <KeyDatesCalendar project={project} tasks={filteredTasks} onOpenTask={onOpenTask} />
      )}
    </div>
  );
}

function ToggleBtn({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 px-3 h-8 rounded-full text-xs font-medium transition-colors',
        active
          ? 'bg-background text-foreground shadow-sm'
          : 'text-muted-foreground hover:text-foreground'
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  );
}