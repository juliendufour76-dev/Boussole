import React from 'react';
import { STATE_META, STATE_ORDER } from '@/lib/monitoring';

// Résumé global de la supervision du parc (nombre de sites par état).
export default function ParcSummary({ counts, total, className = 'mb-6 bg-card' }) {
  const connected = total - counts.not_connected;
  return (
    <div className={`${className} rounded-2xl border border-border/60 p-4 flex flex-wrap items-center gap-x-6 gap-y-3`}>
      <div className="pr-6 md:border-r border-border/60">
        <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Supervision</div>
        <div className="text-lg font-semibold text-foreground">
          {connected}
          <span className="text-muted-foreground font-normal text-sm"> / {total} sites connectés</span>
        </div>
      </div>
      {STATE_ORDER.map((key) => (
        <div key={key} className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATE_META[key].hex }} />
          <span className="text-sm font-semibold text-foreground">{counts[key]}</span>
          <span className="text-xs text-muted-foreground">{STATE_META[key].label}</span>
        </div>
      ))}
    </div>
  );
}