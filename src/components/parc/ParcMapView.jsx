import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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

  return (
    <div className="theme-galaxy absolute inset-0 bg-galaxy text-foreground" onPointerDown={() => setTouched(true)}>
      <ParcMap3D nodes={nodes} selectedId={selectedId} onSelect={setSelectedId} />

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
            initial={{ x: '110%' }}
            animate={{ x: 0 }}
            exit={{ x: '110%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            className="absolute z-20 right-4 bottom-4 top-[calc(var(--shell-h,9rem)_+_1rem)] w-[400px] max-w-[calc(100vw-2rem)]"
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