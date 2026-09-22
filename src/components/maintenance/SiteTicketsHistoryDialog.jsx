import React, { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { base44 } from '@/api/base44Client';
import TicketsHistory from './TicketsHistory';

// Historique complet des tickets d'un site (tous statuts, y compris validés).
export default function SiteTicketsHistoryDialog({ open, onOpenChange, site, onOpenTicket }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !site?.id) return;
    setLoading(true);
    base44.entities.Ticket.filter({ site_id: site.id }, '-created_date', 500).then((list) => {
      setTickets(list);
      setLoading(false);
    });
  }, [open, site?.id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="w-4 h-4" /> Historique des tickets — {site?.name}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-6 h-6 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          <TicketsHistory
            tickets={tickets}
            sites={site ? [site] : []}
            onOpenTicket={onOpenTicket}
            hideClientFilter
          />
        )}
      </DialogContent>
    </Dialog>
  );
}