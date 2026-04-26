import React from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Link2, BookOpen, Folder, Globe, Sparkles, Star, Zap, Briefcase,
  Image, Video, Music, MessageCircle, StickyNote,
  Trash2, Edit3, ExternalLink, GripVertical, Maximize2, Minimize2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ICONS = {
  Link2, BookOpen, Folder, Globe, Sparkles, Star, Zap, Briefcase,
  Image, Video, Music, MessageCircle, StickyNote,
};

function AdminControls({ tile, onEdit, onDelete, onResize, dragHandleProps }) {
  return (
    <>
      <div
        {...(dragHandleProps || {})}
        onClick={(e) => e.stopPropagation()}
        className="absolute top-2 left-2 p-1.5 rounded-full bg-background/95 border border-border opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
        title="Déplacer"
      >
        <GripVertical className="w-3 h-3" />
      </div>
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onResize?.();
          }}
          className="p-1.5 rounded-full bg-background/95 border border-border hover:bg-muted text-muted-foreground hover:text-foreground"
          title={tile.width === 2 ? 'Réduire' : 'Agrandir'}
        >
          {tile.width === 2 ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
        </button>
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
    </>
  );
}

export default function CustomTile({ tile, onClick, onEdit, onDelete, onResize, isAdmin, dragHandleProps }) {
  const Icon = ICONS[tile.icon] || (tile.type === 'note' ? StickyNote : Link2);
  const isAccent = tile.variant === 'accent';
  const isInlineNote = tile.type === 'note' && tile.display_inline;

  // Inline note: display content directly, no popup
  if (isInlineNote) {
    return (
      <div
        className={cn(
          'relative group p-4 rounded-2xl border h-full',
          isAccent ? 'bg-accent border-transparent' : 'bg-card border-border'
        )}
      >
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-lg bg-background border border-border flex items-center justify-center text-foreground shrink-0">
            <Icon className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm text-foreground leading-tight">
            {tile.label}
          </div>
        </div>
        {tile.content ? (
          <div className="prose prose-sm max-w-none text-foreground text-[13px] leading-relaxed">
            <ReactMarkdown>{tile.content}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">Note vide.</p>
        )}

        {isAdmin && (
          <AdminControls
            tile={tile}
            onEdit={onEdit}
            onDelete={onDelete}
            onResize={onResize}
            dragHandleProps={dragHandleProps}
          />
        )}
      </div>
    );
  }

  return (
    <div className="relative group h-full">
      <button
        onClick={onClick}
        className={cn(
          'w-full h-full flex flex-col justify-between p-4 rounded-2xl border text-left transition-all hover:shadow-sm hover:-translate-y-0.5',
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
        <AdminControls
          tile={tile}
          onEdit={onEdit}
          onDelete={onDelete}
          onResize={onResize}
          dragHandleProps={dragHandleProps}
        />
      )}
    </div>
  );
}