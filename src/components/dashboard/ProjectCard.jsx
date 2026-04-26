import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Circle, CheckCircle2, Calendar } from 'lucide-react';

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

export default function ProjectCard({ project, tasks = [], onClick }) {
  const stats = useMemo(() => {
    const inProgress = tasks.filter(
      (t) => t.status === 'todo' || t.status === 'in_progress' || t.status === 'blocked'
    ).length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const total = tasks.length;
    return { inProgress, done, total };
  }, [tasks]);

  const dDay = daysUntil(project.delivery_date);
  const accentColor = project.color || '#f75126';

  return (
    <motion.button
      whileHover={{ y: -2 }}
      onClick={onClick}
      className="group text-left rounded-2xl p-5 border transition-all hover:shadow-md w-full"
      style={{
        background: '#ffffff',
        borderColor: 'rgba(17, 35, 49, 0.08)',
      }}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ background: accentColor }}
          />
          <span
            className="text-[10px] uppercase tracking-[0.15em] font-medium"
            style={{ color: '#112331', opacity: 0.5 }}
          >
            {STATUS_LABELS[project.status] || project.status}
          </span>
        </div>
        <ArrowUpRight
          className="w-4 h-4 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: '#f75126' }}
        />
      </div>

      <h3
        className="font-serif text-2xl leading-tight mb-1"
        style={{ color: '#112331' }}
      >
        {project.name}
      </h3>
      {project.client_name && (
        <p className="text-sm mb-5" style={{ color: '#112331', opacity: 0.6 }}>
          {project.client_name}
        </p>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div
          className="rounded-xl p-3 border"
          style={{ background: '#efeae2', borderColor: 'rgba(17, 35, 49, 0.06)' }}
        >
          <div
            className="text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1"
            style={{ color: '#112331', opacity: 0.55 }}
          >
            <Circle className="w-2.5 h-2.5" /> En cours
          </div>
          <div
            className="font-serif text-xl"
            style={{ color: '#112331' }}
          >
            {stats.inProgress}
          </div>
        </div>
        <div
          className="rounded-xl p-3 border"
          style={{ background: '#efeae2', borderColor: 'rgba(17, 35, 49, 0.06)' }}
        >
          <div
            className="text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1"
            style={{ color: '#112331', opacity: 0.55 }}
          >
            <CheckCircle2 className="w-2.5 h-2.5" /> Terminées
          </div>
          <div
            className="font-serif text-xl"
            style={{ color: '#112331' }}
          >
            {stats.done}
          </div>
        </div>
        <div
          className="rounded-xl p-3 border"
          style={{ background: '#efeae2', borderColor: 'rgba(17, 35, 49, 0.06)' }}
        >
          <div
            className="text-[10px] uppercase tracking-wider mb-1"
            style={{ color: '#112331', opacity: 0.55 }}
          >
            Total
          </div>
          <div
            className="font-serif text-xl"
            style={{ color: '#112331' }}
          >
            {stats.total}
          </div>
        </div>
      </div>

      {/* Delivery date */}
      <div
        className="flex items-center justify-between pt-4 border-t text-xs"
        style={{ borderColor: 'rgba(17, 35, 49, 0.08)' }}
      >
        <div className="flex items-center gap-1.5" style={{ color: '#112331', opacity: 0.65 }}>
          <Calendar className="w-3.5 h-3.5" />
          <span>Livraison {formatDate(project.delivery_date)}</span>
        </div>
        {dDay !== null && dDay >= 0 && (
          <span
            className="text-[10px] px-2 py-0.5 rounded-full font-medium"
            style={{ background: '#f75126', color: '#ffffff' }}
          >
            J−{dDay}
          </span>
        )}
        {dDay !== null && dDay < 0 && (
          <span
            className="text-[10px] px-2 py-0.5 rounded-full font-medium"
            style={{ background: 'rgba(17, 35, 49, 0.08)', color: '#112331' }}
          >
            Échue
          </span>
        )}
      </div>
    </motion.button>
  );
}