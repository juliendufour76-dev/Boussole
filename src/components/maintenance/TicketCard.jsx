import React from 'react';
import { Calendar, Rocket, Timer, Clock } from 'lucide-react';
import PriorityBadge from './PriorityBadge';
import TypeBadge from './TypeBadge';
import { formatMinutes, minutesSince, parseDate } from '@/lib/ticketTime';

const ACCENT = { high: 'bg-destructive', medium: 'bg-warning', low: 'bg-muted-foreground/30' };

function formatDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

const initials = (name = '') => name.split(/[\s.@]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

export default function TicketCard({ ticket, site, onClick, onComplete }) {
  const overdue = ticket.due_date && parseDate(ticket.due_date) < new Date();
  const running = ticket.status === 'in_progress' && ticket.started_at;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onClick()}
      className="relative w-full text-left rounded-xl bg-card border border-border/60 p-3 pl-4 overflow-hidden hover:border-primary/40 hover:shadow-md transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span aria-hidden className={`absolute left-0 inset-y-0 w-1 ${ACCENT[ticket.priority] || ACCENT.low}`} />
      <div className="flex items-center gap-1.5 flex-wrap mb-2">
        <span className="text-[10px] font-mono text-muted-foreground">#{ticket.ticket_number || '—'}</span>
        <TypeBadge type={ticket.type} />
        <PriorityBadge priority={ticket.priority} />
      </div>
      <div className="text-sm font-medium text-foreground leading-snug line-clamp-2">{ticket.title}</div>
      {site && <div className="text-[11px] text-muted-foreground truncate mt-1">{site.name}</div>}

      <div className="flex items-center justify-between gap-2 mt-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="w-5 h-5 rounded-full bg-secondary text-secondary-foreground text-[9px] font-semibold flex items-center justify-center shrink-0">
            {ticket.assignee_name ? initials(ticket.assignee_name) : '?'}
          </span>
          <span className="truncate">{ticket.assignee_name || <span className="italic">Non assigné</span>}</span>
        </span>
        <span className="flex items-center gap-2 shrink-0">
          {ticket.intervention_duration_minutes > 0 ? (
            <span className="flex items-center gap-1" title="Durée saisie"><Timer className="w-3 h-3" />{formatMinutes(ticket.intervention_duration_minutes)}</span>
          ) : running ? (
            <span className="flex items-center gap-1 text-primary" title="En cours depuis"><Clock className="w-3 h-3" />{formatMinutes(minutesSince(ticket.started_at))}</span>
          ) : null}
          {ticket.due_date && (
            <span className={`flex items-center gap-1 ${overdue ? 'text-destructive font-medium' : ''}`}>
              <Calendar className="w-3 h-3" />{formatDate(ticket.due_date)}
            </span>
          )}
        </span>
      </div>

      {onComplete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onComplete();
          }}
          className={`mt-3 w-full h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            ticket.status === 'todo'
              ? 'border border-border text-muted-foreground hover:text-foreground hover:border-foreground/40'
              : 'bg-primary text-primary-foreground hover:bg-primary/90'
          }`}
        >
          <Rocket className="w-3.5 h-3.5" /> Ticket terminé
        </button>
      )}
    </div>
  );
}