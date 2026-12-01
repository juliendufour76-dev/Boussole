import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Globe2, ExternalLink, Pencil, Plug, X, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { STATE_META, getMonitorState } from '@/lib/monitoring';
import MonitoringSections from './MonitoringSections';
import SiteFacts from './SiteFacts';

// Fiche d'un site en verre sombre, à droite de la carte galaxie.
export default function SiteDetailPanel({ site, monitor, openTickets, onEdit, onHistory, onConnect, onClose }) {
  const state = getMonitorState(monitor);
  const meta = STATE_META[state];
  const hasData = !!monitor?.last_report_at || !!monitor?.uptime_checked_at;

  return (
    <aside className="h-full flex flex-col rounded-3xl border border-border bg-card/80 backdrop-blur-2xl shadow-2xl overflow-hidden">
      <div className="flex-1 overflow-y-auto scrollbar-thin p-7 pb-10 space-y-7">
        <header className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-full bg-foreground p-2.5 flex items-center justify-center shrink-0">
            {site.logo_url ? (
              <img src={site.logo_url} alt="" className="w-full h-full object-contain" />
            ) : (
              <Globe2 className="w-5 h-5 text-background" />
            )}
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            <h2 className="font-display text-[26px] font-semibold leading-tight text-foreground break-words">{site.name}</h2>
            {site.url && (
              <a href={site.url} target="_blank" rel="noopener noreferrer" className="mt-1 text-[13px] text-muted-foreground hover:text-primary inline-flex items-center gap-1 max-w-full">
                <span className="truncate">{site.url}</span> <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            )}
          </div>
          <button onClick={onClose} aria-label="Fermer" className="w-9 h-9 rounded-full inline-flex items-center justify-center text-muted-foreground hover:bg-foreground/10 hover:text-foreground shrink-0">
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full" style={{ backgroundColor: `${meta.hex}24`, color: meta.hex }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.hex }} /> {meta.label}
          </span>
          {monitor?.last_report_at && (
            <span className="text-[13px] text-muted-foreground">
              Dernier rapport {formatDistanceToNow(new Date(monitor.last_report_at), { addSuffix: true, locale: fr })}
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-3">
          <span className={`font-display text-[56px] font-semibold leading-none tabular-nums ${openTickets > 0 ? 'text-warning' : 'text-foreground'}`}>{openTickets}</span>
          <span className="text-[13px] text-muted-foreground">ticket{openTickets > 1 ? 's' : ''} ouvert{openTickets > 1 ? 's' : ''}</span>
        </div>

        <SiteFacts site={site} />

        <section>
          <div className="font-display text-[11px] font-medium tracking-[0.1em] text-muted-foreground/70 mb-3">Supervision</div>
          {state === 'not_connected' && (
            <div className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
              Supervision non connectée. Installez le plugin UpSite Monitor sur ce WordPress pour remonter son état.
            </div>
          )}
          {state === 'pending' && !hasData && (
            <div className="rounded-2xl border border-dashed border-border bg-foreground/5 p-4 text-sm text-muted-foreground">
              Clé générée. En attente de la première remontée du plugin.
            </div>
          )}
          {state === 'stale' && (
            <div className="mb-4 rounded-2xl bg-foreground/5 p-3 text-xs text-muted-foreground">
              Données expirées : aucune remontée récente. Les valeurs ci-dessous peuvent ne plus refléter l'état réel.
            </div>
          )}
          {hasData && <MonitoringSections monitor={monitor} />}
        </section>
      </div>

      <div className="relative -mt-8 px-7 pt-8 pb-5 space-y-2 bg-gradient-to-t from-card via-card/95 to-transparent">
        <Button onClick={onEdit} className="w-full h-11 rounded-xl gap-2 font-semibold">
          <Pencil className="w-4 h-4" /> Modifier la fiche
        </Button>
        <div className={`grid gap-2 ${onConnect ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <Button onClick={onHistory} variant="outline" className="h-10 rounded-xl gap-1.5 text-xs border-foreground/15 bg-transparent text-foreground hover:bg-foreground/10 hover:text-foreground">
            <History className="w-3.5 h-3.5" /> Historique des tickets
          </Button>
          {onConnect && (
            <Button onClick={onConnect} variant="outline" className="h-10 rounded-xl gap-1.5 text-xs border-foreground/15 bg-transparent text-foreground hover:bg-foreground/10 hover:text-foreground">
              <Plug className="w-3.5 h-3.5" /> {monitor ? 'Reconnecter le plugin' : 'Connecter le plugin'}
            </Button>
          )}
        </div>
        <button onClick={onClose} className="w-full py-1 text-sm text-muted-foreground hover:text-foreground">Fermer</button>
      </div>
    </aside>
  );
}