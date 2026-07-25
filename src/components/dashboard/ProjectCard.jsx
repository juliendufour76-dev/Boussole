import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, BookOpen, CheckCircle2, Calendar, Circle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import ProjectActionsMenu from './ProjectActionsMenu';

const STATUS_LABELS = {
  draft: 'Brouillon',
  active: 'Actif',
  on_hold: 'En pause',
  completed: 'Terminé',
  archived: 'Archivé',
};

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80';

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
  const cover = project.cover_image_url || FALLBACK_IMAGE;
  const tags = [STATUS_LABELS[project.status] || project.status, project.service_tag].filter(
    Boolean
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full"
    >
      <Card
        onClick={onClick}
        className="group relative h-full overflow-hidden rounded-2xl border-border/50 bg-card/30 backdrop-blur-md transition-all duration-300 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 cursor-pointer"
      >
        {/* Actions menu */}
        {(onArchiveToggle || onDelete) && (
          <div className="absolute top-3 right-3 z-20">
            <ProjectActionsMenu
              project={project}
              onArchiveToggle={onArchiveToggle}
              onDelete={onDelete}
            />
          </div>
        )}

        {/* Image Section */}
        <div className="relative aspect-[16/9] overflow-hidden">
          {project.cover_image_url ? (
            <motion.img
              src={cover}
              alt={project.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div
              className="h-full w-full transition-transform duration-500 group-hover:scale-110"
              style={{
                background: `linear-gradient(135deg, ${accentColor}, hsl(var(--background)))`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-40" />

          {/* Accent dot + tags */}
          <div className="absolute bottom-3 left-3 flex items-center gap-2 flex-wrap">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-background/50"
              style={{ background: accentColor }}
            />
            {tags.map((tag, index) => (
              <Badge
                key={index}
                variant="secondary"
                className="bg-background/50 backdrop-blur-sm hover:bg-background/80"
              >
                {tag}
              </Badge>
            ))}
          </div>

          {/* Hover Overlay Action */}
          <div className="absolute inset-0 flex items-center justify-center bg-background/20 backdrop-blur-[2px] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <motion.span
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/25"
            >
              <BookOpen className="h-4 w-4" />
              Ouvrir le projet
            </motion.span>
          </div>
        </div>

        {/* Content Section */}
        <div className="flex flex-col gap-4 p-5">
          <div className="space-y-2">
            <h3 className="text-xl font-semibold leading-tight tracking-tight text-foreground transition-colors group-hover:text-primary flex items-center gap-2">
              <span className="truncate">{project.name}</span>
              <ArrowUpRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-primary shrink-0" />
            </h3>
            {project.client_name && (
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {project.client_name}
              </p>
            )}
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Circle className="h-3 w-3" />
              {stats.inProgress} en cours
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3 w-3" />
              {stats.done} terminées
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-border/50 pt-4">
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8 border border-border/50">
                <AvatarImage src={project.cover_image_url} alt={project.client_name} />
                <AvatarFallback>
                  {(project.client_name || project.name || '?')[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col text-xs">
                <span className="font-medium text-foreground">
                  {project.client_name || 'Client'}
                </span>
                <span className="text-muted-foreground">
                  {project.service_tag || 'Projet'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>{formatDate(project.delivery_date)}</span>
              {dDay !== null && dDay >= 0 && (
                <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full font-medium bg-primary text-primary-foreground">
                  J−{dDay}
                </span>
              )}
              {dDay !== null && dDay < 0 && (
                <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full font-medium bg-muted text-foreground">
                  Échue
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}