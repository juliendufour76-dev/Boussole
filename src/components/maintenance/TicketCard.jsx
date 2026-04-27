import React from 'react';
import { Calendar, ExternalLink } from 'lucide-react';
import PriorityBadge from './PriorityBadge';
import TypeBadge from './TypeBadge';

function formatDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export default function TicketCard({ ticket, site, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-xl bg-card border border-border/60 p-3 hover:border-primary/40 hover:shadow-sm transition group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-mono text-muted-foreground">
            #{ticket.ticket_number || '—'}
          </span>
          <TypeBadge type={ticket.type} />
          <PriorityBadge priority={ticket.priority} />
        </div>
        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition shrink-0" />
      </div>
      <div className="text-sm font-medium text-foreground leading-snug mb-2 line-clamp-2">
        {ticket.title}
      </div>
      {site && (
        <div className="text-[11px] text-muted-foreground truncate mb-2">{site.name}</div>
      )}
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="truncate">
          {ticket.assignee_name || (
            <span className="italic">Non assigné</span>
          )}
        </span>
        {ticket.due_date && (
          <span className="flex items-center gap-1 shrink-0 ml-2">
            <Calendar className="w-3 h-3" />
            {formatDate(ticket.due_date)}
          </span>
        )}
      </div>
    </button>
  );
}