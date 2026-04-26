import React from 'react';
import {
  Link2, BookOpen, Folder, Globe, Sparkles, Star, Zap, Briefcase,
  Image, Video, Music, MessageCircle, StickyNote,
  Trash2, Edit3, ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ICONS = {
  Link2, BookOpen, Folder, Globe, Sparkles, Star, Zap, Briefcase,
  Image, Video, Music, MessageCircle, StickyNote,
};

export default function CustomTile({ tile, onClick, onEdit, onDelete, isAdmin }) {
  const Icon = ICONS[tile.icon] || (tile.type === 'note' ? StickyNote : Link2);
  const isAccent = tile.variant === 'accent';

  return (
    <div className="relative group">
      <button
        onClick={onClick}
        className={cn(
          'w-full flex flex-col justify-between p-4 rounded-2xl border text-left transition-all hover:shadow-sm hover:-translate-y-0.5',
          isAccent
            ? 'bg-accent border-transparent hover:bg-accent/80'
            : 'bg-card border-border hover:border-foreground/30'
        )}
      >
        <div className="flex items-start justify-between">
          <div className="w-9 h-9 rounded-xl bg-background border border-border flex items-center justify-center text-foreground">
            <Icon className="w-4 h-4" />
          </div>
          {tile.type === 'link' && (
            <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
          )}
        </div>
        <div className="mt-6">
          <div className="font-serif text-base text-foreground leading-tight line-clamp-2">
            {tile.label}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5 group-hover:text-foreground transition">
            {tile.type === 'note' ? 'Lire la note →' : 'Ouvrir →'}
          </div>
        </div>
      </button>

      {isAdmin && (
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit?.();
            }}
            className="p-1.5 rounded-full bg-background/95 border border-border hover:bg-muted text-muted-foreground hover:text-foreground"
            title="Modifier"
          >
            <Edit3 className="w-3 h-3" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.();
            }}
            className="p-1.5 rounded-full bg-background/95 border border-border hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
            title="Supprimer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}