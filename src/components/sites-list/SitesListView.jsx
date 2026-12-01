import React from 'react';
import { motion } from 'framer-motion';
import SupervisionCard from './SupervisionCard';
import KpiCard from './KpiCard';
import SitesTable from './SitesTable';
import { countStates } from '@/lib/monitoring';

const fadeUp = (i) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay: i * 0.06 } });

// Vue « Liste » de l'annuaire des sites : en-tête, synthèse, filtres et registre des sites.
export default function SitesListView({ sites, filteredSites, monitorsBySite, openTicketsFor, actions, filters, onOpen, onCreate, onReset }) {
  const covered = sites.filter((s) => s.under_contract).length;

  return (
    <div className="max-w-[120rem] mx-auto space-y-5">
      <motion.div {...fadeUp(0)} className="flex items-end justify-between gap-4 flex-wrap pb-2">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Maintenance Pump up</div>
          <h1 className="mt-1 font-display font-semibold text-[2rem] md:text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.05] text-foreground">Annuaire des sites</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{sites.length}</span> site{sites.length > 1 ? 's' : ''} référencé{sites.length > 1 ? 's' : ''} ·{' '}
            <span className="font-semibold text-foreground">{covered}</span> sous contrat
          </p>
        </div>
        {actions}
      </motion.div>

      {sites.length > 0 && (
        <motion.div {...fadeUp(1)} className="grid lg:grid-cols-12 gap-4">
          <SupervisionCard counts={countStates(sites, monitorsBySite)} total={sites.length} />
          <KpiCard sites={sites} />
        </motion.div>
      )}

      {sites.length > 0 && (
        <div className="sticky top-[calc(var(--shell-h,8rem)_+_12px)] z-20 rounded-[14px] border border-border bg-card p-2">
          {filters}
        </div>
      )}

      <motion.div {...fadeUp(2)}>
        <SitesTable
          sites={filteredSites}
          total={sites.length}
          monitorsBySite={monitorsBySite}
          openTicketsFor={openTicketsFor}
          onOpen={onOpen}
          onCreate={onCreate}
          onReset={onReset}
        />
      </motion.div>
    </div>
  );
}