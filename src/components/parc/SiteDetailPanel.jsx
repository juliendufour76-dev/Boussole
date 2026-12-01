import React, { useState } from 'react';
import { Pencil, Plug, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { STATE_META, getMonitorState } from '@/lib/monitoring';
import MonitoringSections from './MonitoringSections';
import SiteFacts from './SiteFacts';
import SitePanelHeader from './SitePanelHeader';

const SECONDARY =
  'h-10 rounded-xl gap-1.5 text-xs border-foreground/20 bg-transparent text-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary';

// Fiche d'un site en verre sombre, à droite de la carte galaxie. Réductible pour dégager le plan.
export default function SiteDetailPanel({ site, monitor, openTickets, onEdit, onHistory, onConnect, onClose }) {
  const [collapsed, setCollapsed] = useState(false);
  const state = getMonitorState(monitor);
  const meta = STATE_META[state];
  const hasData = !!monitor?.last_report_at || !!monitor?.uptime_checked_at;
  const titleId = `site-panel-${site.id}`;

  return (
    <aside
      aria-labelledby={titleId}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="pointer-events-auto max-h-full flex flex-col rounded-3xl border border-border bg-card/95 backdrop-blur-2xl shadow-2xl overflow-hidden"
    >
      <div className="p-5 pb-4 border-b border-border">
        <SitePanelHeader site={site} monitor={monitor} meta={meta} openTickets={openTickets} titleId={titleId} collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} onClose={onClose} />
      </div>

      {!collapsed && (
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin px-5 py-5 space-y-6">
          <SiteFacts site={site} />
          <section aria-labelledby={`${titleId}-sup`}>
            <h3 id={`${titleId}-sup`} className="font-display text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground mb-3">Supervision</h3>
            {state === 'not_connected' && (
              <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                Supervision non connectée. Installez le plugin UpSite Monitor sur ce WordPress pour remonter son état.
              </p>
            )}
            {state === 'pending' && !hasData && (
              <p className="rounded-2xl border border-dashed border-border bg-foreground/5 p-4 text-sm text-muted-foreground">
                Clé générée. En attente de la première remontée du plugin.
              </p>
            )}
            {state === 'stale' && (
              <p role="note" className="mb-4 rounded-2xl bg-foreground/5 p-3 text-xs text-foreground">
                Données expirées : aucune remontée récente. Les valeurs ci-dessous peuvent ne plus refléter l'état réel.
              </p>
            )}
            {hasData && <MonitoringSections monitor={monitor} />}
          </section>
        </div>
      )}

      <div className="px-5 py-4 space-y-2 border-t border-border">
        <Button onClick={onEdit} className="w-full h-11 rounded-xl gap-2 font-semibold focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-card">
          <Pencil className="w-4 h-4" /> Modifier la fiche
        </Button>
        <div className={`grid gap-2 ${onConnect ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <Button onClick={onHistory} variant="outline" className={SECONDARY}>
            <History className="w-3.5 h-3.5" /> Historique
          </Button>
          {onConnect && (
            <Button onClick={onConnect} variant="outline" className={SECONDARY}>
              <Plug className="w-3.5 h-3.5" /> {monitor ? 'Reconnecter' : 'Connecter le plugin'}
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}