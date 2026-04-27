import React, { useEffect, useState } from 'react';
import { Archive, ExternalLink, Calendar } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { base44 } from '@/api/base44Client';
import TypeBadge from './TypeBadge';
import PriorityBadge from './PriorityBadge';

function formatDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ArchivedTicketsDialog({ open, onOpenChange, site, onOpenTicket }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !site?.id) return;
    setLoading(true);
    base44.entities.Ticket.filter(
      { site_id: site.id, status: 'validated' },
      '-validated_at',
      500
    ).then((list) => {
      setTickets(list);
      setLoading(false);
    });
  }, [open, site?.id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Archive className="w-4 h-4" /> Tickets archivés — {site?.name}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-6 h-6 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
          </div>
        ) : tickets.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            Aucun ticket archivé pour ce site.
          </div>
        ) : (
          <div className="space-y-2">
            {tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => onOpenTicket?.(t)}
                className="w-full text-left rounded-xl bg-card border border-border/60 p-3 hover:border-primary/40 hover:shadow-sm transition group"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono text-muted-foreground">
                      #{t.ticket_number || '—'}
                    </span>
                    <TypeBadge type={t.type} />
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition shrink-0" />
                </div>
                <div className="text-sm font-medium text-foreground leading-snug mb-1 line-clamp-2">
                  {t.title}
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="truncate">
                    {t.assignee_name || <span className="italic">Non assigné</span>}
                  </span>
                  {t.validated_at && (
                    <span className="flex items-center gap-1 shrink-0 ml-2">
                      <Calendar className="w-3 h-3" />
                      Validé le {formatDate(t.validated_at)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}