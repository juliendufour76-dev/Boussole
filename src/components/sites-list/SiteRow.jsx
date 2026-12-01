import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { STATE_META, getMonitorState } from '@/lib/monitoring';
import { SiteLogo, ContractChip, Referent, TicketsPill, GscCells } from './SiteRowCells';

export const ROW_GRID =
  'min-[1200px]:grid min-[1200px]:grid-cols-[40px_minmax(200px,1.4fr)_118px_minmax(160px,1fr)_120px_64px_repeat(4,64px)_16px] min-[1200px]:gap-3';

export default function SiteRow({ site, monitor, openTickets, onOpen, index }) {
  const state = getMonitorState(monitor);
  const meta = STATE_META[state];
  const tint = state === 'critical' ? '0d' : state === 'warning' ? '08' : null;
  const animate = index < 12;

  return (
    <motion.button
      type="button"
      onClick={() => onOpen(site)}
      initial={animate ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: animate ? index * 0.025 : 0 }}
      className={`group relative w-full text-left px-6 py-3.5 min-[1200px]:py-0 min-[1200px]:h-[72px] flex flex-wrap items-center gap-x-3 gap-y-2.5 ${ROW_GRID} hover:bg-muted/60 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary`}
    >
      {state !== 'ok' && <span className="absolute left-0 inset-y-0 w-[3px]" style={{ backgroundColor: meta.hex }} />}
      {tint && <span className="absolute inset-0 pointer-events-none" style={{ backgroundColor: `${meta.hex}${tint}` }} />}

      <SiteLogo site={site} />
      <div className="relative flex-1 min-w-0">
        <div className="text-[15px] font-semibold text-foreground truncate">{site.name}</div>
        <div className="text-[13px] text-muted-foreground truncate">
          <span className="text-[10.5px] uppercase tracking-[0.08em]">{site.cms || 'Site web'}</span>
          {site.url && <> · {site.url}</>}
        </div>
      </div>
      <span className="relative flex items-center gap-2 min-w-0">
        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: meta.hex, boxShadow: `0 0 0 4px ${meta.hex}2e` }} />
        <span className="hidden sm:inline text-[12.5px] text-foreground truncate">{meta.label}</span>
      </span>

      <span className="basis-full h-0 order-last min-[1200px]:hidden" />
      <div className="order-last pl-[52px] min-[1200px]:pl-0 flex items-center gap-4 min-[1200px]:contents">
        <div className="min-w-0 space-y-1">
          <ContractChip site={site} />
          {site.contract_description && (
            <div className="hidden min-[1200px]:block text-[13px] text-muted-foreground truncate">{site.contract_description}</div>
          )}
        </div>
        <Referent name={site.agency_owner_name} />
      </div>
      <span className="relative"><TicketsPill count={openTickets} /></span>
      <GscCells site={site} />
      <ChevronRight className="relative w-4 h-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-1 group-hover:text-primary" />
    </motion.button>
  );
}