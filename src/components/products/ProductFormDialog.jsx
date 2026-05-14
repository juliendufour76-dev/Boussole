import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { SERVICE_TAGS, SERVICE_TAG_KEYS } from '@/lib/serviceTags';

const EMPTY = { name: '', service_tag: 'SEO', description: '', deliverables: '' };

export default function ProductFormDialog({ open, onOpenChange, product, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ ...EMPTY, ...(product || {}) });
  }, [open, product]);

  const submit = async () => {
    if (!form.name || !form.service_tag) return;
    setSaving(true);
    const payload = { ...form, status: product?.status || 'active' };
    delete payload.id;
    delete payload.created_date;
    delete payload.updated_date;
    delete payload.created_by;
    const saved = product?.id
      ? await base44.entities.Product.update(product.id, payload)
      : await base44.entities.Product.create(payload);
    setSaving(false);
    onSaved?.(saved);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{product?.id ? 'Modifier le produit' : 'Nouveau produit'}</DialogTitle>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Taxonomie de service *</label>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              {SERVICE_TAG_KEYS.map((key) => {
                const cfg = SERVICE_TAGS[key];
                const active = form.service_tag === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setForm({ ...form, service_tag: key })}
                    className="px-3 py-1.5 text-xs font-semibold rounded-full transition border"
                    style={{
                      background: active ? cfg.bg : 'transparent',
                      color: active ? cfg.fg : 'rgba(0,0,0,0.55)',
                      borderColor: active ? cfg.ring : 'rgba(0,0,0,0.15)',
                    }}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">Nom du produit *</label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1"
              placeholder="Ex: Audit SEO complet, Campagne Google Ads…"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">Description courte</label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 min-h-[60px] text-sm"
              placeholder="À quoi sert ce produit ?"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">Livrables</label>
            <Textarea
              value={form.deliverables}
              onChange={(e) => setForm({ ...form, deliverables: e.target.value })}
              className="mt-1 min-h-[80px] text-sm"
              placeholder="- Audit technique\n- Recommandations\n- Reporting mensuel…"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={submit} disabled={saving || !form.name} className="gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {product?.id ? 'Enregistrer' : 'Créer le produit'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}