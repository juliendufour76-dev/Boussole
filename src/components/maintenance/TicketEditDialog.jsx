import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TICKET_TYPES } from '@/lib/maintenance';

export default function TicketEditDialog({ open, onOpenChange, ticket, onUpdated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'bug',
    page_url: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ticket && open) {
      setForm({
        title: ticket.title || '',
        description: ticket.description || '',
        type: ticket.type || 'bug',
        page_url: ticket.page_url || '',
      });
    }
  }, [ticket, open]);

  const handleSave = async () => {
    if (!ticket?.id || !form.title.trim()) return;
    setSaving(true);
    try {
      const updated = await base44.entities.Ticket.update(ticket.id, {
        title: form.title.trim(),
        description: form.description,
        type: form.type,
        page_url: form.page_url || null,
      });
      onUpdated?.(updated);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Modifier le ticket</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Titre *</label>
            <Input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Type</label>
            <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
              <SelectTrigger className="mt-1 h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(TICKET_TYPES || [
                  { value: 'bug', label: 'Bug' },
                  { value: 'evolution', label: 'Évolution' },
                  { value: 'info', label: 'Information' },
                  { value: 'other', label: 'Autre' },
                ]).map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">URL de la page</label>
            <Input
              value={form.page_url}
              onChange={(e) => setForm((f) => ({ ...f, page_url: e.target.value }))}
              placeholder="https://..."
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <Textarea
              rows={5}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={saving || !form.title.trim()}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}