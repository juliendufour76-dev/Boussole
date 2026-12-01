import React, { useEffect, useRef } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Globe2, ExternalLink, X, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';

const ICON_BTN =
  'w-9 h-9 rounded-full inline-flex items-center justify-center text-muted-foreground hover:bg-foreground/10 hover:text-foreground shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';

// En-tête compact de la fiche : identité, état, tickets ouverts, réduire / fermer.
export default function SitePanelHeader({ site, monitor, meta, openTickets, titleId, collapsed, onToggle, onClose }) {
  const titleRef = useRef(null);
  // Place le focus clavier sur la fiche à chaque nouveau site sélectionné.
  useEffect(() => { titleRef.current?.focus(); }, [site.id]);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-full bg-foreground p-2 flex items-center justify-center shrink-0">
          {site.logo_url ? <img src={site.logo_url} alt="" className="w-full h-full object-contain" /> : <Globe2 className="w-4 h-4 text-background" aria-hidden="true" />}
        </div>
        <div className="flex-1 min-w-0">
          <h2 id={titleId} ref={titleRef} tabIndex={-1} className="font-display text-xl font-semibold leading-tight text-foreground break-words focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
            {site.name}
          </h2>
          {site.url && (
            <a href={site.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 text-[13px] text-muted-foreground hover:text-primary inline-flex items-center gap-1 max-w-full rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <span className="truncate">{site.url}</span> <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="sr-only">(nouvel onglet)</span>
            </a>
          )}
        </div>
        <button onClick={onToggle} aria-expanded={!collapsed} aria-label={collapsed ? 'Afficher le détail' : 'Réduire la fiche'} title={collapsed ? 'Afficher le détail' : 'Réduire la fiche'} className={ICON_BTN}>
          {collapsed ? <ChevronsUpDown className="w-4 h-4" /> : <ChevronsDownUp className="w-4 h-4" />}
        </button>
        <button onClick={onClose} aria-label="Fermer la fiche (Échap)" title="Fermer (Échap)" className={ICON_BTN}>
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-x-4 gap-y-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: `${meta.hex}26`, color: meta.hex }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.hex }} aria-hidden="true" />
          <span className="sr-only">État :</span> {meta.label}
        </span>
        <span className="text-[13px] text-foreground">
          <span className={`font-display text-lg font-semibold tabular-nums ${openTickets > 0 ? 'text-warning' : ''}`}>{openTickets}</span>{' '}
          <span className="text-muted-foreground">ticket{openTickets > 1 ? 's' : ''} ouvert{openTickets > 1 ? 's' : ''}</span>
        </span>
      </div>
      {monitor?.last_report_at && (
        <p className="text-xs text-muted-foreground -mt-2">
          Dernier rapport {formatDistanceToNow(new Date(monitor.last_report_at), { addSuffix: true, locale: fr })}
        </p>
      )}
    </div>
  );
}