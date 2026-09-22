import React, { useState } from 'react';
import { Paperclip } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const IMAGE_RE = /\.(png|jpe?g|gif|webp|avif)(\?|$)/i;

// Grille de miniatures de captures d'écran, cliquables pour agrandissement plein écran.
// Les pièces jointes non-images sont affichées en tant que liens.
export default function ScreenshotsView({ attachments = [] }) {
  const [active, setActive] = useState(null);

  if (!attachments.length) return null;

  const images = attachments.filter((a) => IMAGE_RE.test(a.url || ''));
  const others = attachments.filter((a) => !IMAGE_RE.test(a.url || ''));

  return (
    <div>
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((a) => (
            <button
              key={a.url}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActive(a);
              }}
              title={a.name || 'Capture'}
              className="block rounded-lg overflow-hidden border border-border/60 hover:border-primary/60 hover:shadow-md transition"
            >
              <img
                src={a.url}
                alt={a.name || 'Capture'}
                loading="lazy"
                className="w-20 h-16 object-cover"
              />
            </button>
          ))}
        </div>
      )}
      {others.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {others.map((a) => (
            <a
              key={a.url}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground bg-muted px-2 py-1 rounded-md"
            >
              <Paperclip className="w-3 h-3" />
              <span className="truncate max-w-[180px]">{a.name}</span>
            </a>
          ))}
        </div>
      )}

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-4xl">
          <DialogTitle className="text-sm text-muted-foreground font-normal truncate pr-6">
            {active?.name || 'Capture'}
          </DialogTitle>
          {active && (
            <img
              src={active.url}
              alt={active.name || 'Capture'}
              className="w-full rounded-xl border border-border/60"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}