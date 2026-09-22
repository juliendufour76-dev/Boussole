import React, { useMemo, useState } from 'react';
import { Search, History, RotateCcw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TICKET_TYPES, priorityMeta } from '@/lib/maintenance';
import StatusBadge from '@/components/maintenance/StatusBadge';
import TypeBadge from '@/components/maintenance/TypeBadge';

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function TicketsHistory({ tickets, sites, onOpenTicket, hideClientFilter = false }) {
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const siteById = useMemo(
    () => Object.fromEntries(sites.map((s) => [s.id, s])),
    [sites]
  );
  const clients = useMemo(
    () => [...new Set(sites.map((s) => s.client_name).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [sites]
  );

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      const site = siteById[t.site_id];
      if (clientFilter !== 'all' && (site?.client_name || '—') !== clientFilter) return false;
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (dateFrom && new Date(t.created_date) < new Date(`${dateFrom}T00:00:00`)) return false;
      if (dateTo && new Date(t.created_date) > new Date(`${dateTo}T23:59:59`)) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        String(t.ticket_number || '').includes(q) ||
        (site?.name || '').toLowerCase().includes(q)
      );
    });
  }, [tickets, siteById, search, clientFilter, typeFilter, dateFrom, dateTo]);

  const hasFilters = search || clientFilter !== 'all' || typeFilter !== 'all' || dateFrom || dateTo;

  const reset = () => {
    setSearch('');
    setClientFilter('all');
    setTypeFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div>
      {/* Filtres */}
      <div className="flex items-center gap-2 flex-wrap mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un ticket…"
            className="pl-9 h-10 rounded-xl border-0 bg-card"
          />
        </div>
        {!hideClientFilter && (
          <Select value={clientFilter} onValueChange={setClientFilter}>
            <SelectTrigger className="h-10 w-48 rounded-xl">
              <SelectValue placeholder="Tous les clients" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les clients</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-10 w-40 rounded-xl">
            <SelectValue placeholder="Tous les types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les types</SelectItem>
            {TICKET_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.icon} {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-10 rounded-xl border-0 bg-card w-[150px]"
            title="Créé après le"
          />
          <span className="text-xs text-muted-foreground">→</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-10 rounded-xl border-0 bg-card w-[150px]"
            title="Créé avant le"
          />
        </div>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            className="gap-1.5 rounded-full text-muted-foreground"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser
          </Button>
        )}
      </div>

      <div className="text-xs text-muted-foreground mb-3">
        {filtered.length} ticket{filtered.length > 1 ? 's' : ''} sur {tickets.length} au total
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
          <History className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
          <h3 className="text-xl font-semibold mb-2 text-foreground">Aucun ticket trouvé</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Aucun ticket ne correspond à ces critères de recherche.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/40 text-left">
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">N°</th>
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Titre</th>
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Client</th>
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Site</th>
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Type</th>
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Priorité</th>
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Statut</th>
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Demandeur</th>
                  <th className="px-4 py-3 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Créé le</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => {
                  const site = siteById[t.site_id];
                  const p = priorityMeta(t.priority);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => onOpenTicket(t)}
                      className="border-b border-border/40 last:border-0 cursor-pointer hover:bg-muted/40 transition"
                    >
                      <td className="px-4 py-3 text-muted-foreground tabular-nums whitespace-nowrap">
                        {t.ticket_number ? `#${t.ticket_number}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground max-w-[280px]">
                        <div className="truncate">{t.title}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {site?.client_name || '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {site?.name || '—'}
                      </td>
                      <td className="px-4 py-3"><TypeBadge type={t.type} /></td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-medium"
                          style={{ color: p.color }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: p.color }} />
                          {p.label}
                        </span>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap max-w-[160px]">
                        <div className="truncate">{t.requester_name || t.requester_email || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {formatDate(t.created_date)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}