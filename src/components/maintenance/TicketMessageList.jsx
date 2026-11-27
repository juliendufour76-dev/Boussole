import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowRightLeft, UserPlus, Sparkles, Paperclip, Mail } from 'lucide-react';

const KIND_ICONS = {
  status_change: ArrowRightLeft,
  assignment: UserPlus,
  creation: Sparkles,
};

function Initials({ name }) {
  const i = (name || '?')
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div className="w-7 h-7 rounded-full bg-foreground text-background flex items-center justify-center text-[10px] font-medium shrink-0">
      {i}
    </div>
  );
}

export default function TicketMessageList({ messages }) {
  if (!messages.length) {
    return (
      <div className="text-sm text-muted-foreground italic text-center py-6">
        Aucun message pour le moment.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((m) => {
        const isSystem = m.kind && m.kind !== 'message';
        const Icon = KIND_ICONS[m.kind];
        if (isSystem) {
          return (
            <div
              key={m.id}
              className="flex items-center gap-2 text-[11px] text-muted-foreground py-1"
            >
              {Icon && <Icon className="w-3 h-3" />}
              <span className="italic">{m.content}</span>
              <span className="opacity-60">
                · {m.author_name} ·{' '}
                {formatDistanceToNow(new Date(m.created_date), { addSuffix: true, locale: fr })}
              </span>
            </div>
          );
        }
        const isClient = m.author_type === 'client';
        return (
          <div key={m.id} className={`flex gap-2.5 ${isClient ? '' : 'flex-row-reverse'}`}>
            <Initials name={m.author_name} />
            <div className={`max-w-[80%] ${isClient ? '' : 'items-end flex flex-col'}`}>
              <div className="text-[11px] text-muted-foreground mb-1">
                {m.author_name}
                {m.source === 'email' && (
                  <span className="inline-flex items-center gap-1 ml-1.5 px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px]">
                    <Mail className="w-2.5 h-2.5" /> via e-mail
                  </span>
                )}
                {' · '}
                {formatDistanceToNow(new Date(m.created_date), { addSuffix: true, locale: fr })}
              </div>
              <div
                className={`rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                  isClient
                    ? 'bg-card border border-border/60 text-foreground'
                    : 'bg-foreground text-background'
                }`}
              >
                {m.content}
              </div>
              {m.attachments?.length > 0 && (
                <div className="mt-2 space-y-1">
                  {m.attachments.map((a, i) => (
                    <a
                      key={i}
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-[11px] text-primary hover:underline"
                    >
                      <Paperclip className="w-3 h-3" />
                      {a.name || 'Fichier'}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}