import React from 'react';
import { Calendar, User } from 'lucide-react';

const PRIORITY_DOT = {
  low: 'bg-muted-foreground/30',
  medium: 'bg-warning',
  high: 'bg-destructive',
};

const COMP_BADGE = {
  SEO: 'bg-emerald-500/10 text-emerald-700',
  SEA: 'bg-blue-500/10 text-blue-700',
  Data: 'bg-purple-500/10 text-purple-700',
};

function formatShortDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export default function KanbanCard({ task, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-xl p-3 bg-card border border-border/60 hover:border-primary/40 hover:shadow-sm transition group"
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <h4 className="text-sm font-medium text-foreground leading-snug flex-1 line-clamp-2">
          {task.title}
        </h4>
        <span
          className={`w-2 h-2 rounded-full shrink-0 mt-1 ${PRIORITY_DOT[task.priority] || PRIORITY_DOT.medium}`}
          title={`Priorité : ${task.priority}`}
        />
      </div>

      <div className="flex items-center gap-1.5 flex-wrap mt-2">
        {task.competency && (
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${COMP_BADGE[task.competency] || ''}`}
          >
            {task.competency}
          </span>
        )}
        {task.due_date && (
          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Calendar className="w-2.5 h-2.5" />
            {formatShortDate(task.due_date)}
          </span>
        )}
        {task.assignee_name && (
          <span className="text-[10px] text-muted-foreground flex items-center gap-1 ml-auto">
            <User className="w-2.5 h-2.5" />
            {task.assignee_name.split(' ')[0]}
          </span>
        )}
      </div>
    </button>
  );
}