import React from 'react';
import { ShieldCheck, Globe2, CalendarClock } from 'lucide-react';

function formatFr(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

/**
 * Section dashboard KPI au-dessus de l'annuaire des sites maintenance.
 * - Sites sous maintenance (under_contract)
 * - Sites référencés (total)
 * - Prochain contrat à renouveler (plus proche contract_end_date à venir)
 */
export default function SitesDashboard({ sites }) {
  const referenced = sites.length;
  const underMaintenance = sites.filter((s) => s.under_contract).length;

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const upcoming = sites
    .filter((s) => s.contract_end_date)
    .map((s) => ({ site: s, date: new Date(s.contract_end_date) }))
    .filter((x) => x.date.getTime() >= now.getTime())
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const next = upcoming[0];
  const nextLabel = next ? next.site.name : 'Aucune échéance';
  const nextDate = next ? formatFr(next.site.contract_end_date) : '—';
  const nextDays = next
    ? Math.ceil((next.date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const cards = [
    {
      icon: ShieldCheck,
      label: 'Sites sous maintenance',
      value: String(underMaintenance),
      hint: `${referenced} référencé${referenced > 1 ? 's' : ''}`,
      tone: 'text-green-600 bg-green-50',
    },
    {
      icon: Globe2,
      label: 'Sites référencés',
      value: String(referenced),
      hint: underMaintenance > 0 ? `${underMaintenance} sous contrat` : 'Aucun contrat',
      tone: 'text-primary bg-primary/10',
    },
    {
      icon: CalendarClock,
      label: 'Prochain contrat à renouveler',
      value: nextLabel,
      hint: nextDate
        ? nextDays != null
          ? `${nextDate} · dans ${nextDays} j`
          : nextDate
        : 'Aucune échéance renseignée',
      tone: 'text-amber-600 bg-amber-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.label}
            className="rounded-2xl border border-border/50 bg-card p-4 flex items-start gap-3"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${c.tone}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                {c.label}
              </div>
              <div className="text-lg font-semibold text-foreground leading-tight truncate mt-0.5">
                {c.value}
              </div>
              <div className="text-[11px] text-muted-foreground truncate">{c.hint}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}