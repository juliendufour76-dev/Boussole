// Outils de mesure du temps de traitement des tickets.

// Les dates Base44 peuvent arriver sans fuseau : on les considère en UTC.
export function parseDate(d) {
  if (!d) return null;
  const s = String(d);
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`);
}

export function formatMinutes(total) {
  const m = Math.max(0, Math.round(Number(total) || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`;
}

export function minutesSince(d) {
  const start = parseDate(d);
  if (!start) return 0;
  return Math.max(1, Math.round((Date.now() - start.getTime()) / 60000));
}

// Durée proposée à la clôture : saisie existante, sinon temps écoulé depuis le passage « En cours ».
export function suggestDuration(ticket) {
  if (ticket.intervention_duration_minutes > 0) {
    return { minutes: ticket.intervention_duration_minutes, source: 'Durée déjà saisie sur le ticket' };
  }
  if (ticket.started_at) {
    return { minutes: minutesSince(ticket.started_at), source: 'Temps écoulé depuis le passage « En cours »' };
  }
  return { minutes: minutesSince(ticket.created_date), source: 'Temps écoulé depuis la création du ticket' };
}