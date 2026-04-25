import React, { useState } from 'react';
import { Play, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function OnboardingVideo({ url }) {
  const [open, setOpen] = useState(false);
  if (!url) return null;

  // Convert youtube/vimeo URLs to embed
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
        className="group relative w-full overflow-hidden rounded-2xl bg-primary text-primary-foreground p-6 md:p-8 text-left hover:shadow-xl transition-shadow"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-brand/30 to-transparent" />
        <div className="relative flex items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-primary-foreground text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
            <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider opacity-70 mb-1">Visite guidée</div>
            <div className="font-serif text-xl md:text-2xl">Découvrir l'espace en 2 minutes</div>
          </div>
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
            <button onClick={() => setOpen(false)} className="absolute top-6 right-6 text-white/80 hover:text-white">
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