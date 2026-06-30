import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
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
import { generateAccessToken } from '@/lib/maintenance';
import QuickSetupDialog from '@/components/portal/QuickSetupDialog';
import ServiceTagPicker from '@/components/ServiceTagPicker';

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
    client_id: '',
    client_name: '',
    description: '',
    service_tag: '',
    start_date: '',
    delivery_date: '',
  });
  const [clients, setClients] = useState([]);
  const [saving, setSaving] = useState(false);
  const [quickSetupOpen, setQuickSetupOpen] = useState(false);
  const [createdProject, setCreatedProject] = useState(null);

  useEffect(() => {
    if (!open) return;
    base44.entities.Client.list('-updated_date', 500).then((c) => setClients(c || []));
  }, [open]);

  const reset = () => {
    setForm({ name: '', client_id: '', client_name: '', description: '', service_tag: '', start_date: '', delivery_date: '' });
    setCreatedProject(null);
  };

  const handleClientChange = (clientId) => {
    const c = clients.find((cl) => cl.id === clientId);
    setForm((f) => ({ ...f, client_id: clientId, client_name: c?.name || f.client_name }));
  };

  const createProject = async ({ allowEmptyDefaults = false } = {}) => {
    const name = form.name || (allowEmptyDefaults ? 'Nouveau projet' : '');
    const clientName = form.client_name || (allowEmptyDefaults ? 'À définir' : '');
    if (!name || !clientName) return null;
    setSaving(true);
    const payload = {
      ...form,
      name,
      client_name: clientName,
      status: 'active',
      access_token: generateAccessToken(),
      color: '#f85126',
      custom_tiles: DEFAULT_TILES,
      key_dates: [],
    };
    if (!payload.start_date) delete payload.start_date;
    if (!payload.delivery_date) delete payload.delivery_date;
    if (!payload.client_id) delete payload.client_id;
    if (!payload.service_tag) delete payload.service_tag;
    const created = await base44.entities.Project.create(payload);
    setSaving(false);
    return created;
  };

  const submit = async () => {
    const created = await createProject();
    if (!created) return;
    reset();
    onOpenChange(false);
    onCreated?.(created);
  };

  const submitWithQuickSetup = async () => {
    // La configuration rapide peut démarrer même si le formulaire n'est pas rempli :
    // l'IA déduira le nom et le client depuis le brief.
    const created = await createProject({ allowEmptyDefaults: true });
    if (!created) return;
    setCreatedProject(created);
    setQuickSetupOpen(true);
  };

  const handleQuickSetupClose = (open) => {
    setQuickSetupOpen(open);
    if (!open && createdProject) {
      // Configuration rapide fermée → on conclut la création
      onCreated?.(createdProject);
      reset();
      onOpenChange(false);
    }
  };

  return (
    <>
    <Dialog open={open && !quickSetupOpen} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="max-w-lg">
        <div className="flex items-start justify-between gap-3 pr-6">
          <DialogTitle>Nouveau projet</DialogTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={submitWithQuickSetup}
            disabled={saving}
            className="gap-1.5 text-xs"
            title="Créer le projet et le configurer automatiquement à partir d'un brief"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Configuration rapide
          </Button>
        </div>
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
            <label className="text-xs font-medium text-muted-foreground">Client</label>
            {clients.length > 0 ? (
              <Select value={form.client_id} onValueChange={handleClientChange}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Sélectionner un client existant…" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <Input
              value={form.client_name}
              onChange={(e) => setForm({ ...form, client_name: e.target.value, client_id: '' })}
              className="mt-1"
              placeholder={clients.length > 0 ? 'ou saisir un nouveau nom de client *' : 'Nom du client *'}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Taxonomie de service</label>
            <div className="mt-1.5">
              <ServiceTagPicker
                value={form.service_tag}
                onChange={(tag) => setForm({ ...form, service_tag: tag || '' })}
              />
            </div>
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

    <QuickSetupDialog
      open={quickSetupOpen}
      onOpenChange={handleQuickSetupClose}
      project={createdProject}
      onApplied={() => {
        // Le projet vient d'être configuré ; rien à faire de plus,
        // le close handler s'occupe de notifier le parent.
      }}
    />
    </>
  );
}