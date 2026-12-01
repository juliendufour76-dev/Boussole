import React from 'react';
import { motion } from 'framer-motion';
import { STATE_META, STATE_ORDER } from '@/lib/monitoring';

// Carte focale : sites connectés + barre segmentée par état de supervision.
export default function SupervisionCard({ counts, total }) {
  const connected = total - counts.not_connected;
  const present = STATE_ORDER.filter((k) => counts[k] > 0);

  return (
    <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 md:p-7">
      <div className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Supervision</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-display text-[52px] md:text-[64px] font-semibold leading-none tabular-nums text-foreground">{connected}</span>
        <span className="text-lg md:text-xl text-muted-foreground">/ {total} sites connectés</span>
      </div>

      <div className="mt-6 flex gap-[3px] h-3.5">
        {present.map((k, i) => (
          <motion.div
            key={k}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut', delay: i * 0.07 }}
            className="origin-left rounded-[7px]"
            style={{ flexGrow: counts[k], minWidth: 8, backgroundColor: STATE_META[k].hex }}
          />
        ))}
        {present.length === 0 && <div className="flex-1 rounded-[7px] bg-muted" />}
      </div>

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {STATE_ORDER.map((k) => (
          <div key={k} className={counts[k] ? '' : 'opacity-[0.45]'}>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: STATE_META[k].hex }} />
              <span className="font-display text-2xl font-semibold tabular-nums text-foreground">{counts[k]}</span>
            </div>
            <div className="mt-0.5 text-[12.5px] text-muted-foreground leading-snug">{STATE_META[k].label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}