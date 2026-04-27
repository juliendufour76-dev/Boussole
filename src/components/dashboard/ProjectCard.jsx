import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Circle, CheckCircle2, Calendar } from 'lucide-react';
import ProjectActionsMenu from './ProjectActionsMenu';

const STATUS_LABELS = {
  draft: 'Brouillon',
  active: 'Actif',
  on_hold: 'En pause',
  completed: 'Terminé',
  archived: 'Archivé',
};

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function daysUntil(d) {
  if (!d) return null;
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export default function ProjectCard({ project, tasks = [], onClick, onArchiveToggle, onDelete }) {
  const stats = useMemo(() => {
    const inProgress = tasks.filter(
      (t) => t.status === 'todo' || t.status === 'in_progress' || t.status === 'blocked'
    ).length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const total = tasks.length;
    return { inProgress, done, total };
  }, [tasks]);

  const dDay = daysUntil(project.delivery_date);
  const accentColor = project.color || 'hsl(var(--primary))';

  return (
    <motion.button
      whileHover={{ y: -2 }}
      onClick={onClick}
      className="group text-left rounded-2xl p-5 border border-border/60 bg-card transition-all hover:shadow-md hover:border-primary/40 w-full"
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ background: accentColor }}
          />
          <span className="text-[10px] uppercase tracking-[0.15em] font-medium text-muted-foreground">
            {STATUS_LABELS[project.status] || project.status}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <ArrowUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
          {(onArchiveToggle || onDelete) && (
            <ProjectActionsMenu
              project={project}
              onArchiveToggle={onArchiveToggle}
              onDelete={onDelete}
            />
          )}
        </div>
      </div>

      <h3 className="text-2xl font-semibold leading-tight mb-1 text-foreground">
        {project.name}
      </h3>
      {project.client_name && (
        <p className="text-sm mb-5 text-muted-foreground">{project.client_name}</p>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="rounded-xl p-3 border border-border/40 bg-background">
          <div className="text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1 text-muted-foreground">
            <Circle className="w-2.5 h-2.5" /> En cours
          </div>
          <div className="text-xl font-semibold text-foreground">
            {stats.inProgress}
          </div>
        </div>
        <div className="rounded-xl p-3 border border-border/40 bg-background">
          <div className="text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1 text-muted-foreground">
            <CheckCircle2 className="w-2.5 h-2.5" /> Terminées
          </div>
          <div className="text-xl font-semibold text-foreground">
            {stats.done}
          </div>
        </div>
        <div className="rounded-xl p-3 border border-border/40 bg-background">
          <div className="text-[10px] uppercase tracking-wider mb-1 text-muted-foreground">
            Total
          </div>
          <div className="text-xl font-semibold text-foreground">
            {stats.total}
          </div>
        </div>
      </div>

      {/* Delivery date */}
      <div className="flex items-center justify-between pt-4 border-t border-border/60 text-xs">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Calendar className="w-3.5 h-3.5" />
          <span>Livraison {formatDate(project.delivery_date)}</span>
        </div>
        {dDay !== null && dDay >= 0 && (
          <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-primary text-primary-foreground">
            J−{dDay}
          </span>
        )}
        {dDay !== null && dDay < 0 && (
          <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-muted text-foreground">
            Échue
          </span>
        )}
      </div>
    </motion.button>
  );
}