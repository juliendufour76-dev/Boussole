import React, { useEffect, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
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

const COMPETENCIES = ['SEO', 'SEA', 'Data'];

export default function ClientFormDialog({ open, onOpenChange, client, onSaved }) {
  const [form, setForm] = useState({
    name: '',
    contact_name: '',
    contact_email: '',
    notes: '',
    traffic_managers: [],
  });
  const [trafficManagers, setTrafficManagers] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: client?.name || '',
      contact_name: client?.contact_name || '',
      contact_email: client?.contact_email || '',
      notes: client?.notes || '',
      traffic_managers: Array.isArray(client?.traffic_managers) ? client.traffic_managers : [],
    });
    // Charger la liste des Traffic Managers disponibles
    base44.entities.User.filter({ role: 'traffic_manager' }, '-created_date', 200).then((users) => {
      setTrafficManagers(users || []);
    });
  }, [open, client]);

  const addTrafficManager = (email) => {
    const user = trafficManagers.find((u) => u.email === email);
    if (!user) return;
    if (form.traffic_managers.some((tm) => tm.email === email)) return;
    setForm((f) => ({
      ...f,
      traffic_managers: [
        ...f.traffic_managers,
        {
          email: user.email,
          name: user.full_name || user.email,
          competency: (user.competencies && user.competencies[0]) || 'SEO',
        },
      ],
    }));
  };

  const updateTM = (idx, patch) => {
    setForm((f) => ({
      ...f,
      traffic_managers: f.traffic_managers.map((tm, i) => (i === idx ? { ...tm, ...patch } : tm)),
    }));
  };

  const removeTM = (idx) => {
    setForm((f) => ({
      ...f,
      traffic_managers: f.traffic_managers.filter((_, i) => i !== idx),
    }));
  };

  const submit = async () => {
    if (!form.name) return;
    setSaving(true);
    const payload = { ...form, status: client?.status || 'active' };
    const saved = client?.id
      ? await base44.entities.Client.update(client.id, payload)
      : await base44.entities.Client.create(payload);
    setSaving(false);
    onSaved?.(saved);
    onOpenChange(false);
  };

  const availableTMs = trafficManagers.filter(
    (u) => !form.traffic_managers.some((tm) => tm.email === u.email)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{client?.id ? 'Modifier le client' : 'Nouveau client'}</DialogTitle>

        <div className="space-y-3 pt-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Nom du client *</label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1"
              placeholder="Ex: Abot SAS"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Contact</label>
              <Input
                value={form.contact_name}
                onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                className="mt-1"
                placeholder="Nom du contact"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">E-mail</label>
              <Input
                type="email"
                value={form.contact_email}
                onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                className="mt-1"
                placeholder="contact@client.fr"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">Notes</label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1 min-h-[80px]"
              placeholder="Informations utiles, contexte…"
            />
          </div>

          {/* Traffic Managers affectés */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">Traffic Managers</label>
            <div className="mt-1 space-y-2">
              {form.traffic_managers.length === 0 && (
                <p className="text-xs text-muted-foreground italic">
                  Aucun Traffic Manager affecté pour le moment.
                </p>
              )}
              {form.traffic_managers.map((tm, idx) => (
                <div
                  key={tm.email}
                  className="flex items-center gap-2 p-2 rounded-lg border border-border/60 bg-background"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{tm.name}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{tm.email}</div>
                  </div>
                  <Select
                    value={tm.competency}
                    onValueChange={(v) => updateTM(idx, { competency: v })}
                  >
                    <SelectTrigger className="w-24 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPETENCIES.map((c) => (
                        <SelectItem key={c} value={c} className="text-xs">
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => removeTM(idx)}
                    className="h-8 w-8 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}

              {availableTMs.length > 0 && (
                <Select value="" onValueChange={addTrafficManager}>
                  <SelectTrigger className="w-full h-9 text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Plus className="w-3.5 h-3.5" />
                      Ajouter un Traffic Manager
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {availableTMs.map((u) => (
                      <SelectItem key={u.email} value={u.email} className="text-xs">
                        {u.full_name || u.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={submit} disabled={saving || !form.name} className="gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {client?.id ? 'Enregistrer' : 'Créer le client'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}