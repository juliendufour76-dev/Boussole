import React from 'react';
import { CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Sélection du site avec explication du rapprochement automatique.
export default function SiteMatchField({ sites, matches, value, onChange }) {
  const selectedMatch = matches.find((m) => m.site.id === value);
  const matchedIds = new Set(matches.map((m) => m.site.id));
  const others = sites.filter((s) => !matchedIds.has(s.id));

  let hint;
  if (!matches.length) {
    hint = { icon: HelpCircle, cls: 'text-destructive', text: "Aucun site ne correspond à l'expéditeur : choisissez-le manuellement." };
  } else if (selectedMatch?.level === 'exact') {
    hint = { icon: CheckCircle2, cls: 'text-success', text: selectedMatch.reason };
  } else if (selectedMatch) {
    hint = { icon: AlertTriangle, cls: 'text-warning', text: `Suggestion à vérifier : ${selectedMatch.reason}${matches.length > 1 ? ` (${matches.length} sites possibles)` : ''}` };
  } else {
    hint = { icon: AlertTriangle, cls: 'text-muted-foreground', text: 'Site choisi manuellement.' };
  }
  const Icon = hint.icon;

  return (
    <div className="space-y-2">
      <Label>Site / client *</Label>
      <Select value={value || ''} onValueChange={onChange}>
        <SelectTrigger><SelectValue placeholder="Choisir un site…" /></SelectTrigger>
        <SelectContent>
          {matches.map((m) => (
            <SelectItem key={m.site.id} value={m.site.id}>★ {m.site.name}{m.site.url ? ` — ${m.site.url}` : ''}</SelectItem>
          ))}
          {others.map((s) => (
            <SelectItem key={s.id} value={s.id}>{s.name}{s.url ? ` — ${s.url}` : ''}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className={`flex items-start gap-1.5 text-xs ${hint.cls}`}>
        <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {hint.text}
      </p>
    </div>
  );
}