import React from 'react';
import { nextRenewal, formatDateFr } from '@/lib/siteKpis';

const Label = ({ children }) => (
  <div className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{children}</div>
);

// Couverture maintenance, sites référencés et prochaine échéance de contrat.
export default function KpiCard({ sites }) {
  const total = sites.length;
  const covered = sites.filter((s) => s.under_contract).length;
  const next = nextRenewal(sites);

  return (
    <div className="lg:col-span-4 rounded-2xl border border-border bg-card p-6 md:p-7 grid md:grid-cols-3 lg:grid-cols-1 gap-0 md:gap-6 lg:gap-0 divide-y md:divide-y-0 lg:divide-y divide-border">
      <div className="pb-[18px] md:pb-0 lg:pb-[18px]">
        <Label>Couverture maintenance</Label>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="font-display text-4xl font-semibold tabular-nums text-foreground">{covered}</span>
          <span className="text-lg text-muted-foreground">/ {total}</span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
          <div className="h-full rounded-full bg-primary" style={{ width: total ? `${(covered / total) * 100}%` : 0 }} />
        </div>
      </div>
      <div className="py-[18px] md:py-0 lg:py-[18px]">
        <Label>Sites référencés</Label>
        <div className="mt-1 font-display text-4xl font-semibold tabular-nums text-foreground">{total}</div>
      </div>
      <div className="pt-[18px] md:pt-0 lg:pt-[18px] min-w-0">
        <Label>Prochain renouvellement</Label>
        <div className="mt-1 font-display text-2xl font-semibold text-foreground">{next ? formatDateFr(next.contract_end_date) : '—'}</div>
        {next && <div className="text-[13.5px] text-muted-foreground truncate">{next.name}</div>}
      </div>
    </div>
  );
}