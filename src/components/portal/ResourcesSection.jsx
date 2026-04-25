import React from 'react';
import { Link2, FolderOpen, BookOpen, FileText, Video, ArrowUpRight } from 'lucide-react';

const TYPE_ICON = {
  link: Link2,
  drive: FolderOpen,
  guide: BookOpen,
  file: FileText,
  video: Video,
};

export default function ResourcesSection({ resources }) {
  if (!resources.length) return null;

  return (
    <div>
      <h2 className="font-serif text-2xl text-foreground mb-1">Ressources</h2>
      <p className="text-sm text-muted-foreground mb-5">Tout ce qu'il vous faut pour avancer.</p>
      <div className="space-y-2">
        {resources.map((r) => {
          const Icon = TYPE_ICON[r.type] || Link2;
          return (
            <a
              key={r.id}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-muted/40 hover:translate-x-0.5 transition-all"
            >
              <div className="shrink-0 w-10 h-10 rounded-lg bg-secondary text-secondary-foreground flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-foreground">{r.title}</div>
                {r.description && (
                  <div className="text-xs text-muted-foreground truncate">{r.description}</div>
                )}
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition" />
            </a>
          );
        })}
      </div>
    </div>
  );
}