import React from 'react';
import { Globe2, Check, Minus } from 'lucide-react';
import { formatCompact, formatDecimal, formatPercent, initials } from '@/lib/siteKpis';

export function SiteLogo({ site }) {
  return (
    <div className="w-10 h-10 rounded-[10px] bg-muted border border-border flex items-center justify-center shrink-0">
      {site.logo_url ? (
        <img src={site.logo_url} alt="" className="w-6 h-6 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      ) : (
        <Globe2 className="w-4 h-4 text-muted-foreground" />
      )}
    </div>
  );
}

export function ContractChip({ site }) {
  return site.under_contract ? (
    <span className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-muted text-xs font-medium text-foreground">
      <Check className="w-3 h-3" /> Sous contrat
    </span>
  ) : (
    <span className="inline-flex items-center h-6 px-2 rounded-md border border-dashed border-border text-xs text-muted-foreground">Sans contrat</span>
  );
}

export function Referent({ name }) {
  if (!name) return <span className="text-[13px] text-muted-foreground">—</span>;
  return (
    <span className="flex items-center gap-2 min-w-0">
      <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[11px] font-semibold text-foreground shrink-0">{initials(name)}</span>
      <span className="text-[13px] text-foreground truncate">{name}</span>
    </span>
  );
}

export function TicketsPill({ count }) {
  return count > 0 ? (
    <span className="inline-flex items-center justify-center h-[26px] min-w-[26px] px-2 rounded-full bg-primary/10 text-primary font-display text-[13px] font-semibold tabular-nums">{count}</span>
  ) : (
    <span className="text-muted-foreground">—</span>
  );
}

const GSC = [
  ['Clics', (s) => formatCompact(s.gsc_clicks_28d)],
  ['Impr.', (s) => formatCompact(s.gsc_impressions_28d)],
  ['CTR', (s) => formatPercent(s.gsc_ctr_28d)],
  ['Pos.', (s) => formatDecimal(s.gsc_position_28d)],
];

// 4 colonnes Search Console en grand écran ; valeurs avec libellés en ligne sinon.
export function GscCells({ site }) {
  if (site.gsc_sync_status === 'no_access') {
    return (
      <span className="order-last min-[1200px]:order-none min-[1200px]:col-span-4 inline-flex items-center gap-1.5 text-[13px] italic text-muted-foreground">
        <Minus className="w-3.5 h-3.5" /> Pas d'accès GSC
      </span>
    );
  }
  const ok = site.gsc_sync_status === 'ok';
  return (
    <div className={`${ok ? 'flex' : 'hidden'} order-last gap-5 min-[1200px]:contents`}>
      {GSC.map(([label, get]) => (
        <div key={label} className="min-[1200px]:text-right">
          <div className="text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground min-[1200px]:hidden">{label}</div>
          <div className={`font-display text-[15px] font-medium tabular-nums ${ok ? 'text-foreground' : 'text-muted-foreground'}`}>{ok ? get(site) : '—'}</div>
        </div>
      ))}
    </div>
  );
}