import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { generateAccessToken } from '@/lib/maintenance';

const DEFAULT_TILES = [
  { id: 'tile_progress', type: 'progress', label: 'Avancement', icon: 'TrendingUp', width: 2, order: 0, system: true },
  { id: 'tile_key_dates', type: 'key_dates', label: 'Dates clés', icon: 'Calendar', width: 1, order: 1, system: true },
  { id: 'tile_resources', type: 'resources', label: 'Ressources', icon: 'FolderOpen', width: 1, order: 2, system: true },
  { id: 'tile_documents', type: 'documents', label: 'Documents', icon: 'FileText', width: 1, order: 3, system: true },
  { id: 'tile_admin', type: 'resources', label: 'Administration', icon: 'Settings', width: 1, order: 4, system: true },
  { id: 'tile_faq', type: 'faq', label: 'FAQ', icon: 'HelpCircle', width: 2, order: 5, system: true },
];

export default function NewProjectDialog({ open, onOpenChange, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    client_name: '',
    description: '',
    start_date: '',
    delivery_date: '',
  });
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setForm({ name: '', client_name: '', description: '', start_date: '', delivery_date: '' });
  };

  const submit = async () => {
    if (!form.name || !form.client_name) return;
    setSaving(true);
    const payload = {
      ...form,
      status: 'active',
      access_token: generateAccessToken(),
      color: '#f85126',
      custom_tiles: DEFAULT_TILES,
      key_dates: [],
    };
    if (!payload.start_date) delete payload.start_date;
    if (!payload.delivery_date) delete payload.delivery_date;
    const created = await base44.entities.Project.create(payload);
    setSaving(false);
    reset();
    onOpenChange(false);
    onCreated?.(created);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="max-w-lg">
        <DialogTitle>Nouveau projet</DialogTitle>
        <div className="space-y-3 pt-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Nom du projet *</label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1"
              placeholder="Ex: Refonte du site Abot.fr"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Nom du client *</label>
            <Input
              value={form.client_name}
              onChange={(e) => setForm({ ...form, client_name: e.target.value })}
              className="mt-1"
              placeholder="Ex: SNT2 / Abot.fr"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 min-h-[100px]"
              placeholder="Brief, périmètre, objectifs…"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Date de lancement</label>
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Date de livraison</label>
              <Input
                type="date"
                value={form.delivery_date}
                onChange={(e) => setForm({ ...form, delivery_date: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={submit} disabled={saving || !form.name || !form.client_name} className="gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Créer le projet
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}