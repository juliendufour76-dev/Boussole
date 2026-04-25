import React, { useState } from 'react';
import { Play, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CompactVideoButton({ url, title = 'Visite guidée' }) {
  const [open, setOpen] = useState(false);
  if (!url) return null;

  const embedUrl = (() => {
    const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/);
    if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1`;
    const vimeo = url.match(/vimeo\.com\/(\d+)/);
    if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`;
    return url;
  })();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group w-full flex items-center gap-3 p-3 rounded-xl bg-foreground text-background hover:opacity-90 transition text-left"
      >
        <div className="shrink-0 w-9 h-9 rounded-full bg-background text-foreground flex items-center justify-center group-hover:scale-105 transition-transform">
          <Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider opacity-60 leading-none mb-1">
            Vidéo
          </div>
          <div className="font-serif text-sm leading-tight truncate">{title}</div>
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur flex items-center justify-center p-4"
            onClick={() => setOpen(false)}
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute top-6 right-6 text-white/80 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="w-full max-w-4xl aspect-video rounded-2xl overflow-hidden bg-black"
              onClick={(e) => e.stopPropagation()}
            >
              <iframe
                src={embedUrl}
                className="w-full h-full"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}