import React, { useMemo } from 'react';
import {
  TrendingUp, CalendarRange, FileText, BookOpen, HelpCircle,
  Link2, BookOpen as BookIcon, Folder, Globe, Sparkles, Star, Zap, Briefcase,
  Image as ImageIcon, Video, Music, MessageCircle, StickyNote, ExternalLink, Figma,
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

// Inline progress display (used when width=2, can show open link)
function ProgressContent({ tile, tasks, isAdmin }) {
  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, pct, todo: total - done - inProgress };
  }, [tasks]);

  return (
    <div className="bg-foreground text-background rounded-2xl p-5 relative overflow-hidden h-full">
      <div className="absolute top-0 right-0 w-40 h-40 bg-brand/20 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
      <div className="relative">
        <div className="text-[10px] uppercase tracking-[0.15em] opacity-60 mb-2">
          {tile.label || 'Avancement'}
        </div>
        <div className="flex items-end gap-2 mb-3">
          <div className="font-serif text-5xl font-light leading-none">
            {stats.pct}
            <span className="text-2xl opacity-60">%</span>
          </div>
          <div className="text-[11px] opacity-70 mb-1.5">
            {stats.done}/{stats.total}
          </div>
        </div>
        <div className="h-1 bg-background/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand transition-[width] duration-700 ease-out"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
        <div className="flex gap-4 mt-3 text-[10px]">
          <div>
            <div className="opacity-60">En cours</div>
            <div className="font-mono text-sm mt-0.5">{stats.inProgress}</div>
          </div>
          <div>
            <div className="opacity-60">À faire</div>
            <div className="font-mono text-sm mt-0.5">{stats.todo}</div>
          </div>
          <div>
            <div className="opacity-60">Faits</div>
            <div className="font-mono text-sm mt-0.5">{stats.done}</div>
          </div>
        </div>

        {(tile.url || (tile.show_mockup_button && tile.mockup_url)) && (
          <div className="flex flex-wrap gap-2 mt-4">
            {tile.url && (
              <a
                href={tile.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background text-foreground text-xs font-medium hover:bg-background/90 transition"
              >
                <Globe className="w-3.5 h-3.5" /> Voir le site
              </a>
            )}
            {tile.show_mockup_button && tile.mockup_url && (
              <a
                href={tile.mockup_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background/15 text-background text-xs font-medium hover:bg-background/25 transition border border-background/30"
              >
                <Figma className="w-3.5 h-3.5" /> Maquette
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

export default function SystemTileContent({ tile, tasks, documents, resources, faqs, project, isAdmin }) {
  switch (tile.type) {
    case 'progress':
      return <ProgressContent tile={tile} tasks={tasks} isAdmin={isAdmin} />;
    case 'key_dates':
      return (
        <CompactTile
          icon={getIcon(tile.icon, CalendarRange)}
          label={tile.label || 'Dates clés'}
          count={(project.key_dates?.length || 0) + tasks.filter((t) => t.due_date).length}
          variant={tile.variant}
        />
      );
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