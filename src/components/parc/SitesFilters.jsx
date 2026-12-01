import React from 'react';
import { Search, ArrowDownAZ, ArrowUpAZ, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ViewToggle from './ViewToggle';

// Recherche, filtre contrat, tri et bascule carte / liste de l'annuaire des sites.
export default function SitesFilters({ search, onSearch, contractFilter, onContractFilter, sortBy, onSortBy, view, onView }) {
  return (
    <div className="flex flex-1 items-center gap-2 flex-wrap">
      <div className="relative flex-1 min-w-[220px] max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Rechercher un site, un client…"
          className="pl-9 h-10 rounded-xl border border-border/70 bg-card"
        />
      </div>
      <Select value={contractFilter} onValueChange={onContractFilter}>
        <SelectTrigger className="h-10 w-48 bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les contrats</SelectItem>
          <SelectItem value="under">Sous contrat</SelectItem>
          <SelectItem value="none">Sans contrat</SelectItem>
        </SelectContent>
      </Select>
      <Select value={sortBy} onValueChange={onSortBy}>
        <SelectTrigger className="h-10 w-52 bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="name_asc"><span className="flex items-center gap-2"><ArrowDownAZ className="w-3.5 h-3.5" /> Nom (A → Z)</span></SelectItem>
          <SelectItem value="name_desc"><span className="flex items-center gap-2"><ArrowUpAZ className="w-3.5 h-3.5" /> Nom (Z → A)</span></SelectItem>
          <SelectItem value="recent"><span className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> Récemment modifiés</span></SelectItem>
        </SelectContent>
      </Select>
      <ViewToggle value={view} onChange={onView} />
    </div>
  );
}