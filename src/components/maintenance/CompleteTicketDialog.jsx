import React, { useEffect, useState } from 'react';
import { Rocket, Minus, Plus, Timer } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMinutes, suggestDuration } from '@/lib/ticketTime';

const PRESETS = [15, 30, 60, 120, 240];

// Confirmation de clôture : durée calculée automatiquement, corrigeable avant validation.
export default function CompleteTicketDialog({ ticket, onCancel, onConfirm }) {
  const [minutes, setMinutes] = useState(0);
  const suggestion = ticket ? suggestDuration(ticket) : null;

  useEffect(() => {
    if (ticket) setMinutes(suggestDuration(ticket).minutes);
  }, [ticket]);

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const setParts = (h, m) => setMinutes(Math.max(0, (Number(h) || 0) * 60 + (Number(m) || 0)));

  return (
    <Dialog open={!!ticket} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-md rounded-3xl p-0 overflow-hidden">
        <div className="px-6 pt-6 pb-5 bg-muted/40 border-b border-border/60">
          <div className="text-[11px] font-mono text-muted-foreground mb-1">#{ticket?.ticket_number || '—'}</div>
          <DialogTitle className="text-lg leading-snug">{ticket?.title}</DialogTitle>
          <DialogDescription className="mt-1 text-xs">Confirmez le temps passé avant de clôturer le ticket.</DialogDescription>
        </div>

        <div className="px-6 py-6 space-y-5">
          <div className="text-center">
            <div className="font-display text-5xl font-semibold tracking-tight text-foreground tabular-nums">{formatMinutes(minutes)}</div>
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Timer className="w-3.5 h-3.5" /> {suggestion?.source}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <Button type="button" variant="outline" size="icon" aria-label="Retirer 15 minutes" className="rounded-full" onClick={() => setMinutes((m) => Math.max(0, m - 15))}>
              <Minus className="w-4 h-4" />
            </Button>
            <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Input type="number" min="0" aria-label="Heures" value={hours} onChange={(e) => setParts(e.target.value, rest)} className="w-16 h-10 text-center rounded-xl" /> h
            </label>
            <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Input type="number" min="0" max="59" aria-label="Minutes" value={rest} onChange={(e) => setParts(hours, e.target.value)} className="w-16 h-10 text-center rounded-xl" /> min
            </label>
            <Button type="button" variant="outline" size="icon" aria-label="Ajouter 15 minutes" className="rounded-full" onClick={() => setMinutes((m) => m + 15)}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex flex-wrap justify-center gap-1.5">
            {PRESETS.map((p) => (
              <button key={p} type="button" onClick={() => setMinutes(p)} className={`px-3 py-1 rounded-full text-xs border transition ${minutes === p ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/40'}`}>
                {formatMinutes(p)}
              </button>
            ))}
          </div>
        </div>

        <div className="px-6 pb-6 flex gap-2">
          <Button variant="ghost" className="flex-1 h-11 rounded-xl" onClick={onCancel}>Annuler</Button>
          <Button className="flex-[2] h-11 rounded-xl gap-2 font-semibold" disabled={minutes <= 0} onClick={() => onConfirm(minutes)}>
            <Rocket className="w-4 h-4" /> Ticket terminé
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}