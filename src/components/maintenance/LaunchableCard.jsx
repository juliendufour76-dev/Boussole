import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Rocket } from 'lucide-react';

// Enveloppe de carte : au lancement, la carte prend son élan puis file vers la droite comme une fusée.
export default function LaunchableCard({ launching, onLaunched, children }) {
  const reduce = useReducedMotion();
  const animate = launching
    ? reduce
      ? { opacity: 0 }
      : { x: [0, -16, 1800], y: [0, 3, -70], rotate: [0, 2, -9], scale: [1, 0.97, 0.88] }
    : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 };

  return (
    <motion.div
      className={`relative ${launching ? 'z-50 pointer-events-none' : ''}`}
      animate={animate}
      transition={
        launching
          ? reduce
            ? { duration: 0.3 }
            : { duration: 1.15, times: [0, 0.32, 1], ease: ['easeOut', [0.6, 0, 0.9, 0.4]] }
          : { duration: 0 }
      }
      onAnimationComplete={() => launching && onLaunched?.()}
    >
      {launching && !reduce && (
        <>
          <motion.span
            aria-hidden
            className="absolute right-full top-1/2 -translate-y-1/2 h-4 w-40 rounded-full bg-gradient-to-l from-primary via-warning to-transparent blur-[2px] origin-right"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: [0, 0.4, 1.4], opacity: [0, 1, 1] }}
            transition={{ duration: 1.15, times: [0, 0.32, 1] }}
          />
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              aria-hidden
              className="absolute top-1/2 -left-2 w-5 h-5 rounded-full bg-muted-foreground/30"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: [0, 0.7, 0], scale: [0.4, 1.6, 2.2], x: [-4, -30 - i * 18], y: [0, (i - 1) * 14] }}
              transition={{ duration: 0.7, delay: 0.25 + i * 0.08 }}
            />
          ))}
          <motion.span
            aria-hidden
            className="absolute -right-3 -top-3 w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg"
            initial={{ scale: 0, rotate: 0 }}
            animate={{ scale: 1, rotate: 45 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            <Rocket className="w-4 h-4" />
          </motion.span>
        </>
      )}
      {children}
    </motion.div>
  );
}