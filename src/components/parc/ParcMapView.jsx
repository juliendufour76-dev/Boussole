import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MousePointerClick, Orbit } from 'lucide-react';
import ParcMap3D from './ParcMap3D';
import SiteDetailPanel from './SiteDetailPanel';
import { STATE_META, getMonitorState } from '@/lib/monitoring';

// Carte « galaxie » plein écran, sous le menu vitré (hauteur exposée via --shell-h).
export default function ParcMapView({ sites, monitorsBySite, openTicketsFor, onEdit, onConnect, onHistory, legend = null }) {
  const [selectedId, setSelectedId] = useState(null);
  const [touched, setTouched] = useState(false);

  const nodes = useMemo(
    () =>
      [...sites].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr', { sensitivity: 'base' })).map((s) => {
        const state = getMonitorState(monitorsBySite[s.id]);
        return {
          id: s.id,
          name: s.name,
          logo: s.logo_url || null,
          color: STATE_META[state].hex,
          stateLabel: STATE_META[state].label,
          dim: state === 'not_connected',
          pulse: state === 'critical',
        };
      }),
    [sites, monitorsBySite]
  );

  const selected = sites.find((s) => s.id === selectedId);
  const reduceMotion = useReducedMotion();
  // Sur grand écran, la fiche occupe ~376 px à droite : la vue 3D se recentre sur l'espace restant.
  const isDesktop = typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches;
  const insetRight = selected && isDesktop ? 376 : 0;

  return (
    <div className="theme-galaxy absolute inset-0 bg-galaxy text-foreground" onPointerDown={() => setTouched(true)}>
      <ParcMap3D nodes={nodes} selectedId={selectedId} onSelect={setSelectedId} insetRight={insetRight} />

      {legend && <div className="absolute left-4 bottom-4 z-10">{legend}</div>}

      <div
        className={`absolute left-1/2 -translate-x-1/2 bottom-5 hidden md:flex items-center gap-5 text-xs text-muted-foreground/70 pointer-events-none transition-opacity duration-700 ${
          touched ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <span className="inline-flex items-center gap-1.5"><Orbit className="w-3.5 h-3.5" /> Glissez pour pivoter</span>
        <span className="inline-flex items-center gap-1.5"><MousePointerClick className="w-3.5 h-3.5" /> Cliquez sur un site</span>
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            key="panel"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 32 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="absolute z-20 inset-x-3 bottom-3 h-[60vh] flex flex-col justify-end pointer-events-none md:inset-x-auto md:right-4 md:bottom-4 md:top-[calc(var(--shell-h,9rem)_+_1rem)] md:h-auto md:justify-start md:w-[360px]"
          >
            <SiteDetailPanel
              site={selected}
              monitor={monitorsBySite[selected.id]}
              openTickets={openTicketsFor(selected.id)}
              onEdit={() => onEdit(selected)}
              onHistory={() => onHistory(selected)}
              onConnect={onConnect ? () => onConnect(selected) : undefined}
              onClose={() => setSelectedId(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}