import React, { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import DeveloperStatCard from './DeveloperStatCard';

const PERIODS = [
  { id: '7', label: '7 jours' },
  { id: '30', label: '30 jours' },
  { id: 'all', label: 'Tout' },
];

// Indicateurs par développeur : tickets terminés, temps total et moyen, tickets en cours.
export default function DeveloperStats({ tickets, refreshKey, me }) {
  const [period, setPeriod] = useState('30');
  const [data, setData] = useState(null);

  const names = useMemo(() => {
    const map = {};
    tickets.forEach((t) => t.assignee_email && (map[t.assignee_email] = t.assignee_name || t.assignee_email));
    if (me?.email) map[me.email] = me.full_name || me.email;
    return map;
  }, [tickets, me]);

  useEffect(() => {
    let alive = true;
    const doneQuery = { status: 'validated' };
    if (period !== 'all') doneQuery.validated_at = { $gte: new Date(Date.now() - Number(period) * 86400000).toISOString() };
    Promise.all([
      base44.entities.Ticket.aggregate({ query: doneQuery, groupBy: 'assignee_email', sum: ['intervention_duration_minutes'] }),
      base44.entities.Ticket.aggregate({ query: { status: 'in_progress' }, groupBy: 'assignee_email' }),
    ]).then(([done, active]) => {
      if (!alive) return;
      const devs = {};
      const row = (email) => (devs[email || ''] ||= { email, done: 0, minutes: 0, active: 0 });
      (done?.rows || []).forEach((r) => Object.assign(row(r.assignee_email), { done: r.count, minutes: r.sum_intervention_duration_minutes || 0 }));
      (active?.rows || []).forEach((r) => (row(r.assignee_email).active = r.count));
      // L'utilisateur connecté apparaît toujours, même sans activité sur la période.
      if (me?.email) row(me.email);
      setData(Object.values(devs).sort((a, b) => b.done - a.done || b.active - a.active));
    });
    return () => {
      alive = false;
    };
  }, [period, refreshKey, me?.email]);

  const maxDone = Math.max(0, ...(data || []).map((d) => d.done));

  return (
    <section aria-labelledby="dev-stats-title" className="mb-8">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 id="dev-stats-title" className="text-sm font-semibold text-foreground">Activité des développeurs</h2>
        <div className="flex items-center rounded-full border border-border bg-card p-0.5" role="group" aria-label="Période">
          {PERIODS.map((p) => (
            <button key={p.id} onClick={() => setPeriod(p.id)} aria-pressed={period === p.id} className={`px-3 py-1 rounded-full text-[11px] font-medium transition ${period === p.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
      {!data ? (
        <div className="h-[150px] rounded-2xl bg-muted/40 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : data.length === 0 ? (
        <div className="rounded-2xl bg-muted/40 p-6 text-center text-sm text-muted-foreground">Aucune activité sur cette période.</div>
      ) : (
        <div className="flex gap-3 overflow-x-auto scrollbar-thin pb-1">
          {data.map((d) => (
            <DeveloperStatCard key={d.email || 'none'} dev={{ ...d, name: d.email ? names[d.email] || d.email : 'Non assigné' }} maxDone={maxDone} />
          ))}
        </div>
      )}
    </section>
  );
}