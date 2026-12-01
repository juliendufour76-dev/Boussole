import React from 'react';
import { Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ViewToggle from './ViewToggle';

const CONTRACTS = [
  ['all', 'Tous'],
  ['under', 'Sous contrat'],
  ['none', 'Sans contrat'],
];

// Recherche, filtre contrat, tri et bascule carte / liste de l'annuaire des sites.
export default function SitesFilters({ search, onSearch, contractFilter, onContractFilter, sortBy, onSortBy, view, onView }) {
  return (
    <div className="flex flex-1 items-center gap-2 flex-wrap">
      <div className="relative flex-1 min-w-[220px] flex items-center">
        <Search className="w-[18px] h-[18px] absolute left-3 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Rechercher un site, un client…"
          className="w-full h-10 pl-10 pr-3 rounded-[10px] bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:bg-muted/60"
        />
      </div>
      <span className="hidden md:block w-px h-6 bg-border" />
      <div className="flex h-9 rounded-[10px] bg-muted p-0.5 overflow-x-auto" role="tablist">
        {CONTRACTS.map(([v, label]) => (
          <button
            key={v}
            role="tab"
            aria-selected={contractFilter === v}
            onClick={() => onContractFilter(v)}
            className={`px-3 rounded-[8px] text-[13px] whitespace-nowrap border transition-colors ${
              contractFilter === v ? 'bg-card border-border text-foreground font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <Select value={sortBy} onValueChange={onSortBy}>
        <SelectTrigger className="h-9 w-auto gap-2 border-0 shadow-none rounded-[10px] text-[13px] hover:bg-muted/60">
          <span className="text-muted-foreground">Trier :</span> <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="name_asc">A → Z</SelectItem>
          <SelectItem value="name_desc">Z → A</SelectItem>
          <SelectItem value="recent">Récents</SelectItem>
        </SelectContent>
      </Select>
      <ViewToggle value={view} onChange={onView} />
    </div>
  );
}