import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { base44 } from '@/api/base44Client';

const EMPTY = {
  name: '',
  description: '',
  billing_cycle: 'monthly',
  amount: '',
  duration_months: '',
  scope: '',
};

export default function ContractFormDialog({ open, onOpenChange, contract, productId, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ ...EMPTY, ...(contract || {}) });
  }, [open, contract]);

  const submit = async () => {
    if (!form.name) return;
    setSaving(true);
    const payload = {
      ...form,
      product_id: contract?.product_id || productId,
      amount: form.amount === '' || form.amount === null ? undefined : Number(form.amount),
      duration_months:
        form.duration_months === '' || form.duration_months === null
          ? undefined
          : Number(form.duration_months),
      status: contract?.status || 'active',
    };
    delete payload.id;
    delete payload.created_date;
    delete payload.updated_date;
    delete payload.created_by;
    const saved = contract?.id
      ? await base44.entities.ProductContract.update(contract.id, payload)
      : await base44.entities.ProductContract.create(payload);
    setSaving(false);
    onSaved?.(saved);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{contract?.id ? 'Modifier le contrat' : 'Nouveau contrat'}</DialogTitle>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Nom du contrat *</label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1"
              placeholder="Ex: Pack SEO Starter, Audit ponctuel…"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 min-h-[50px] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Cycle de facturation</label>
              <Select
                value={form.billing_cycle}
                onValueChange={(v) => setForm({ ...form, billing_cycle: v })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="one_time">Forfait unique</SelectItem>
                  <SelectItem value="monthly">Mensuel</SelectItem>
                  <SelectItem value="quarterly">Trimestriel</SelectItem>
                  <SelectItem value="yearly">Annuel</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Montant (€ HT)</label>
              <Input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="mt-1"
                placeholder="1500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Durée d'engagement (mois)
            </label>
            <Input
              type="number"
              value={form.duration_months}
              onChange={(e) => setForm({ ...form, duration_months: e.target.value })}
              className="mt-1"
              placeholder="0 = sans engagement"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">Périmètre / inclus</label>
            <Textarea
              value={form.scope}
              onChange={(e) => setForm({ ...form, scope: e.target.value })}
              className="mt-1 min-h-[70px] text-sm"
              placeholder="Ce qui est inclus dans le forfait…"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={submit} disabled={saving || !form.name} className="gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {contract?.id ? 'Enregistrer' : 'Créer le contrat'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}