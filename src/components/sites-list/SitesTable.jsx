import React from 'react';
import { Globe2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SiteRow, { ROW_GRID } from './SiteRow';

const HEAD = 'text-[11px] uppercase tracking-[0.1em] text-muted-foreground';

export default function SitesTable({ sites, total, monitorsBySite, openTicketsFor, onOpen, onCreate, onReset }) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {total > 0 && sites.length > 0 && (
        <div className={`hidden ${ROW_GRID} items-center px-6 h-11 bg-muted border-b border-border`}>
          <span />
          <span className={HEAD}>Site</span>
          <span className={HEAD}>État</span>
          <span className={HEAD}>Contrat</span>
          <span className={HEAD}>Référent</span>
          <span className={HEAD}>Tickets</span>
          <div className="col-span-4">
            <div className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground/70 text-right">Search Console · 28 j</div>
            <div className={`grid grid-cols-4 gap-3 text-right ${HEAD}`}>
              <span>Clics</span><span>Impr.</span><span>CTR</span><span>Pos.</span>
            </div>
          </div>
          <span />
        </div>
      )}

      {total === 0 ? (
        <div className="py-24 px-6 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-muted flex items-center justify-center">
            <Globe2 className="w-5 h-5 text-muted-foreground" />
          </div>
          <h3 className="mt-4 font-display text-[22px] font-semibold text-foreground">Aucun site référencé</h3>
          <p className="mt-1 text-sm text-muted-foreground">Commencez par référencer les sites de votre parc client.</p>
          <Button onClick={onCreate} variant="outline" className="mt-5 gap-2 rounded-[10px]"><Plus className="w-4 h-4" /> Ajouter un site</Button>
        </div>
      ) : sites.length === 0 ? (
        <div className="py-20 px-6 text-center">
          <h3 className="font-display text-xl font-semibold text-foreground">Aucun résultat</h3>
          <p className="mt-1 text-sm text-muted-foreground">Aucun site ne correspond à votre recherche ou à ce filtre.</p>
          <Button onClick={onReset} variant="ghost" className="mt-4 rounded-[10px]">Réinitialiser les filtres</Button>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {sites.map((site, i) => (
            <SiteRow key={site.id} site={site} monitor={monitorsBySite[site.id]} openTickets={openTicketsFor(site.id)} onOpen={onOpen} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}