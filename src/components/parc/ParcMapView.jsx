import React, { useMemo, useState } from 'react';
import { MousePointerClick, Orbit } from 'lucide-react';
import ParcMap3D from './ParcMap3D';
import SiteDetailPanel from './SiteDetailPanel';
import { STATE_META, getMonitorState } from '@/lib/monitoring';

// fullscreen : la carte occupe tout l'écran, sous le menu vitré (hauteur exposée via --shell-h).
export default function ParcMapView({ sites, monitorsBySite, openTicketsFor, onEdit, onConnect, onHistory, fullscreen = false, legend = null }) {
  const [selectedId, setSelectedId] = useState(null);

  const nodes = useMemo(
    () =>
      sites.map((s) => {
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
  const panel = selected && (
    <SiteDetailPanel
      site={selected}
      monitor={monitorsBySite[selected.id]}
      openTickets={openTicketsFor(selected.id)}
      onEdit={() => onEdit(selected)}
      onHistory={() => onHistory(selected)}
      onConnect={onConnect ? () => onConnect(selected) : undefined}
      onClose={() => setSelectedId(null)}
      className={fullscreen ? 'h-full shadow-2xl' : undefined}
    />
  );
  const hints = (
    <>
      <span className="inline-flex items-center gap-1"><Orbit className="w-3.5 h-3.5" /> Glissez pour pivoter</span>
      <span className="inline-flex items-center gap-1"><MousePointerClick className="w-3.5 h-3.5" /> Touchez un site</span>
    </>
  );

  if (fullscreen) {
    return (
      <div className="absolute inset-0">
        <ParcMap3D nodes={nodes} selectedId={selectedId} onSelect={setSelectedId} />
        {legend && <div className="theme-light absolute left-4 bottom-4 max-w-[calc(100vw-2rem)] lg:max-w-[60vw]">{legend}</div>}
        <div className="absolute right-4 bottom-4 hidden xl:flex items-center gap-3 text-[11px] text-white/60 pointer-events-none">
          {selected ? null : hints}
        </div>
        {panel && (
          <div className="absolute right-4 bottom-4 top-[calc(var(--shell-h,9rem)_+_1rem)] w-[420px] max-w-[calc(100vw-2rem)]">
            {panel}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`grid gap-4 ${selected ? 'lg:grid-cols-[1fr_420px]' : ''}`}>
      <div className="relative h-[60vh] lg:h-[72vh] rounded-3xl overflow-hidden bg-space">
        <ParcMap3D nodes={nodes} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="absolute left-4 bottom-4 flex items-center gap-3 text-[11px] text-white/60 pointer-events-none">{hints}</div>
        <div className="absolute right-4 top-4 text-[10px] uppercase tracking-[0.2em] text-white/50 pointer-events-none">
          {sites.length} site{sites.length > 1 ? 's' : ''}
        </div>
      </div>
      {panel}
    </div>
  );
}