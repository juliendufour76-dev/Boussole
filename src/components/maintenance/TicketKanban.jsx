import React from 'react';
import { TICKET_STATUSES } from '@/lib/maintenance';
import TicketCard from './TicketCard';

export default function TicketKanban({ tickets, sites, onOpenTicket }) {
  const sitesById = Object.fromEntries(sites.map((s) => [s.id, s]));
  const grouped = TICKET_STATUSES.map((status) => ({
    ...status,
    tickets: tickets.filter((t) => t.status === status.value),
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {grouped.map((col) => (
        <div key={col.value} className="rounded-2xl bg-muted/40 p-3 min-h-[300px]">
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: col.color }} />
              <span className="text-xs font-medium text-foreground uppercase tracking-wider">
                {col.short}
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">{col.tickets.length}</span>
          </div>
          <div className="space-y-2">
            {col.tickets.length === 0 ? (
              <div className="text-[11px] italic text-muted-foreground/70 text-center py-4">
                Aucun ticket
              </div>
            ) : (
              col.tickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  site={sitesById[ticket.site_id]}
                  onClick={() => onOpenTicket(ticket)}
                />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}