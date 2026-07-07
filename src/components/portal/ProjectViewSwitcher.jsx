import React from 'react';
import { List, Kanban as KanbanIcon, GanttChart } from 'lucide-react';

const COMPETENCIES = [
  { id: 'ALL', label: 'Toutes' },
  { id: 'SEO', label: 'SEO' },
  { id: 'SEA', label: 'SEA' },
  { id: 'Data', label: 'Data' },
];

const VIEWS = [
  { id: 'list', label: 'Liste', icon: List },
  { id: 'kanban', label: 'Kanban', icon: KanbanIcon },
  { id: 'gantt', label: 'Gantt', icon: GanttChart },
];

export default function ProjectViewSwitcher({ view, onViewChange, competency, onCompetencyChange }) {
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
      {/* Onglets compétences */}
      <div className="inline-flex p-1 rounded-xl bg-muted border border-border/60">
        {COMPETENCIES.map((c) => {
          const active = competency === c.id;
          return (
            <button
              key={c.id}
              onClick={() => onCompetencyChange(c.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                active
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {/* Switch vue Liste / Kanban */}
      <div className="inline-flex p-1 rounded-xl bg-muted border border-border/60">
        {VIEWS.map((v) => {
          const Icon = v.icon;
          const active = view === v.id;
          return (
            <button
              key={v.id}
              onClick={() => onViewChange(v.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition flex items-center gap-1.5 ${
                active
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}