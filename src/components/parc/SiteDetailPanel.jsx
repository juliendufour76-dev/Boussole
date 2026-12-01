import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Globe2, ExternalLink, Pencil, Plug, X, Clock, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { STATE_META, getMonitorState } from '@/lib/monitoring';
import MonitoringSections from './MonitoringSections';
import SiteFacts from './SiteFacts';

export default function SiteDetailPanel({ site, monitor, openTickets, onEdit, onHistory, onConnect, onClose, className = 'lg:max-h-[72vh]' }) {
  const state = getMonitorState(monitor);
  const meta = STATE_META[state];
  const hasData = !!monitor?.last_report_at || !!monitor?.uptime_checked_at;

  return (
    <aside className={`${className} rounded-3xl border border-border/60 bg-card p-5 overflow-y-auto scrollbar-thin animate-fade-in`}>
      <div className="flex items-start gap-3">
        {site.logo_url ? (
          <img src={site.logo_url} alt="" className="w-11 h-11 rounded-xl object-contain bg-muted border border-border/40" />
        ) : (
          <div className="w-11 h-11 rounded-xl bg-muted flex items-center justify-center"><Globe2 className="w-4 h-4 text-muted-foreground" /></div>
        )}
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold leading-tight text-foreground truncate">{site.name}</h2>
          {site.url && (
            <a href={site.url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-primary inline-flex items-center gap-1 max-w-full">
              <span className="truncate">{site.url}</span> <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
        </div>
        <button onClick={onClose} aria-label="Fermer" className="p-1.5 rounded-full hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${meta.badge}`}>{meta.label}</span>
        {monitor?.last_report_at && (
          <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> Remontée {formatDistanceToNow(new Date(monitor.last_report_at), { addSuffix: true, locale: fr })}
          </span>
        )}
      </div>

      <SiteFacts site={site} openTickets={openTickets} />

      <div className="mt-5">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">Supervision</div>
        {state === 'not_connected' && (
          <div className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            Supervision non connectée. Installez le plugin UpSite Monitor sur ce WordPress pour remonter son état.
          </div>
        )}
        {state === 'pending' && !hasData && (
          <div className="rounded-2xl border border-dashed border-blue-300 bg-blue-50/50 p-4 text-sm text-blue-800">
            Clé générée. En attente de la première remontée du plugin.
          </div>
        )}
        {state === 'stale' && (
          <div className="mb-3 rounded-2xl bg-slate-100 p-3 text-xs text-slate-700">
            Données expirées : aucune remontée récente. Les valeurs ci-dessous peuvent ne plus refléter l'état réel.
          </div>
        )}
        {hasData && <MonitoringSections monitor={monitor} />}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={onEdit} variant="outline" className="rounded-full gap-2"><Pencil className="w-3.5 h-3.5" /> Modifier la fiche</Button>
        <Button onClick={onHistory} variant="outline" className="rounded-full gap-2"><History className="w-3.5 h-3.5" /> Historique des tickets</Button>
        {onConnect && (
          <Button onClick={onConnect} className="rounded-full gap-2">
            <Plug className="w-3.5 h-3.5" /> {monitor ? 'Reconnecter le plugin' : 'Connecter le plugin'}
          </Button>
        )}
      </div>
    </aside>
  );
}