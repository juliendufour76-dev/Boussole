import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const CYCLE_LABELS = {
  one_time: 'Forfait unique',
  monthly: '/ mois',
  quarterly: '/ trimestre',
  yearly: '/ an',
};

const formatAmount = (amount) => {
  if (amount === undefined || amount === null || amount === '') return null;
  const n = Number(amount);
  if (Number.isNaN(n)) return null;
  return n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};

export default function ContractRow({ contract, onEdit, onDelete }) {
  const cycle = CYCLE_LABELS[contract.billing_cycle] || '';
  const amount = formatAmount(contract.amount);

  return (
    <div className="group flex items-center gap-3 p-2.5 rounded-lg border border-border/40 bg-background hover:border-border transition">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-foreground truncate">{contract.name}</div>
        {contract.scope && (
          <div className="text-[11px] text-muted-foreground truncate">{contract.scope}</div>
        )}
      </div>

      <div className="text-right shrink-0">
        {amount && (
          <div className="text-sm font-semibold text-foreground tabular-nums">
            {amount} € HT
            {contract.billing_cycle !== 'one_time' && (
              <span className="text-[10px] text-muted-foreground ml-0.5">{cycle}</span>
            )}
          </div>
        )}
        {contract.duration_months ? (
          <div className="text-[10px] text-muted-foreground">
            engagement {contract.duration_months} mois
          </div>
        ) : contract.billing_cycle && contract.billing_cycle !== 'one_time' ? (
          <div className="text-[10px] text-muted-foreground">sans engagement</div>
        ) : null}
      </div>

      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition shrink-0">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onEdit}>
          <Pencil className="w-3 h-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onDelete}>
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}