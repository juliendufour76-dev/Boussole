import React, { useMemo } from 'react';
import {
  TrendingUp, CalendarRange, FileText, BookOpen, HelpCircle,
  Link2, BookOpen as BookIcon, Folder, Globe, Sparkles, Star, Zap, Briefcase,
  Image as ImageIcon, Video, Music, MessageCircle, StickyNote, ExternalLink, Figma,
  Calendar as CalendarIcon, ArrowRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const TILE_ICONS = {
  TrendingUp, CalendarRange, FileText, BookOpen, HelpCircle,
  Link2, Folder, Globe, Sparkles, Star, Zap, Briefcase,
  Image: ImageIcon, Video, Music, MessageCircle, StickyNote,
};

function getIcon(name, fallback) {
  return TILE_ICONS[name] || fallback;
}

function CountBadge({ value }) {
  if (value == null) return null;
  return (
    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-background/70 text-muted-foreground border border-border">
      {value}
    </span>
  );
}

// Inline progress display — compact, with embedded next key dates
export function ProgressContent({ tile, tasks, project, isAdmin, onOpenKeyDates }) {
  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, pct, todo: total - done - inProgress };
  }, [tasks]);

  const upcoming = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fromKeyDates = (project?.key_dates || [])
      .filter((k) => k.date)
      .map((k) => ({ label: k.label, date: k.date, kind: 'milestone' }));
    const fromTasks = tasks
      .filter((t) => t.due_date && t.status !== 'done')
      .map((t) => ({ label: t.title, date: t.due_date, kind: 'task' }));
    return [...fromKeyDates, ...fromTasks]
      .filter((d) => new Date(d.date) >= today)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 2);
  }, [project, tasks]);

  const fmt = (d) =>
    new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  return (
    <div className="bg-foreground text-background rounded-2xl p-4 relative overflow-hidden h-full">
      <div className="absolute top-0 right-0 w-32 h-32 bg-brand/20 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
      <div className="relative">
        <div className="text-[10px] uppercase tracking-[0.15em] opacity-60 mb-2">
          {tile.label || 'Avancement'}
        </div>
        <div className="flex items-end gap-2 mb-2">
          <div className="font-serif text-4xl font-light leading-none">
            {stats.pct}
            <span className="text-xl opacity-60">%</span>
          </div>
          <div className="text-[11px] opacity-70 mb-1">
            {stats.done}/{stats.total}
          </div>
        </div>
        <div className="h-1 bg-background/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand transition-[width] duration-700 ease-out"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
        <div className="flex gap-4 mt-2.5 text-[10px]">
          <div>
            <span className="opacity-60">En cours</span>{' '}
            <span className="font-mono">{stats.inProgress}</span>
          </div>
          <div>
            <span className="opacity-60">À faire</span>{' '}
            <span className="font-mono">{stats.todo}</span>
          </div>
          <div>
            <span className="opacity-60">Faits</span>{' '}
            <span className="font-mono">{stats.done}</span>
          </div>
        </div>

        {/* Embedded key dates */}
        <div className="mt-3 pt-3 border-t border-background/15">
          <div className="flex items-center justify-between mb-1.5">
            <div className="text-[10px] uppercase tracking-[0.15em] opacity-60 flex items-center gap-1.5">
              <CalendarIcon className="w-3 h-3" /> Dates clés
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenKeyDates?.();
              }}
              className="text-[10px] opacity-70 hover:opacity-100 transition flex items-center gap-1"
            >
              Voir tout <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {upcoming.length === 0 ? (
            <div className="text-[11px] opacity-50 italic">Aucune date à venir</div>
          ) : (
            <ul className="space-y-1">
              {upcoming.map((d, i) => (
                <li key={i} className="flex items-center justify-between text-[11px] gap-2">
                  <span className="truncate opacity-90">{d.label}</span>
                  <span className="font-mono opacity-70 shrink-0">{fmt(d.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {(tile.url || (tile.show_mockup_button && tile.mockup_url)) && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {tile.url && (
              <a
                href={tile.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background text-foreground text-[11px] font-medium hover:bg-background/90 transition"
              >
                <Globe className="w-3 h-3" /> Voir le site
              </a>
            )}
            {tile.show_mockup_button && tile.mockup_url && (
              <a
                href={tile.mockup_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background/15 text-background text-[11px] font-medium hover:bg-background/25 transition border border-background/30"
              >
                <Figma className="w-3 h-3" /> Maquette
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Compact tile (icon + label + count). Used for non-progress system tiles
// and link tiles when width=1.
function CompactTile({ icon: Icon, label, count, variant }) {
  const isAccent = variant === 'accent';
  return (
    <div
      className={cn(
        'w-full h-full flex flex-col justify-between p-4 rounded-2xl border transition-all hover:shadow-sm hover:-translate-y-0.5',
        isAccent
          ? 'bg-accent border-transparent hover:bg-accent/80'
          : 'bg-card border-border hover:border-foreground/30'
      )}
    >
      <div className="flex items-start justify-between">
        <div className="w-9 h-9 rounded-xl bg-background border border-border flex items-center justify-center text-foreground">
          <Icon className="w-4 h-4" />
        </div>
        <CountBadge value={count} />
      </div>
      <div className="mt-6">
        <div className="font-serif text-base text-foreground leading-tight line-clamp-2">
          {label}
        </div>
      </div>
    </div>
  );
}

export default function SystemTileContent({ tile, tasks, documents, resources, faqs, project, isAdmin, onOpenKeyDates }) {
  switch (tile.type) {
    case 'progress':
      return <ProgressContent tile={tile} tasks={tasks} project={project} isAdmin={isAdmin} onOpenKeyDates={onOpenKeyDates} />;
    case 'key_dates':
      // Key dates are now embedded inside the progress tile — render nothing here.
      return null;
    case 'documents':
      return (
        <CompactTile
          icon={getIcon(tile.icon, FileText)}
          label={tile.label || 'Administratif'}
          count={documents.length}
          variant={tile.variant || 'accent'}
        />
      );
    case 'resources':
      return (
        <CompactTile
          icon={getIcon(tile.icon, BookOpen)}
          label={tile.label || 'Ressources'}
          count={resources.length}
          variant={tile.variant}
        />
      );
    case 'faq':
      return (
        <CompactTile
          icon={getIcon(tile.icon, HelpCircle)}
          label={tile.label || 'FAQ'}
          count={faqs.length}
          variant={tile.variant}
        />
      );
    default:
      return null;
  }
}