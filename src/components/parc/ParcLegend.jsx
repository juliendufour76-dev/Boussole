import React, { useState } from 'react';
import { STATE_META, STATE_ORDER } from '@/lib/monitoring';

// Légende de supervision en verre sombre, posée sur la carte galaxie.
export default function ParcLegend({ counts, total }) {
  const [open, setOpen] = useState(false);
  const connected = total - counts.not_connected;

  return (
    <div className="w-[240px] max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card/70 backdrop-blur-2xl shadow-2xl px-[18px] py-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-baseline justify-between gap-3 text-left md:cursor-default"
      >
        <span className="font-display text-xs font-medium tracking-[0.08em] text-muted-foreground">Supervision</span>
        <span className="font-display text-[22px] font-semibold tabular-nums text-foreground leading-none">
          {connected}
          <span className="text-base text-muted-foreground/60"> / {total}</span>
        </span>
      </button>
      <div className="text-[11px] text-right text-muted-foreground/60 mt-1">sites connectés</div>
      <div className={`${open ? 'block' : 'hidden'} md:block`}>
        <div className="my-3 h-px bg-border" />
        <ul className="space-y-2.5">
          {STATE_ORDER.map((key) => (
            <li key={key} className={`flex items-center gap-2.5 text-[13px] ${counts[key] ? '' : 'opacity-40'}`}>
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: STATE_META[key].hex, boxShadow: `0 0 6px ${STATE_META[key].hex}` }}
              />
              <span className="flex-1 text-muted-foreground">{STATE_META[key].label}</span>
              <span className="font-medium tabular-nums text-foreground">{counts[key]}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}