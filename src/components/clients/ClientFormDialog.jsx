import React, { useEffect, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import {
  IdentitySection,
  CompanySection,
  MarketingSection,
  SEASection,
  SEOSection,
  OtherChannelsSection,
  PlatformSection,
  AnalyticsSection,
  MissionSection,
} from './ClientFormSections';
import ServiceTagsSelector from './ServiceTagsSelector';

const COMPETENCIES = ['SEO', 'SEA', 'Data'];

const EMPTY_FORM = {
  name: '',
  notes: '',
  service_tags: [],
  traffic_managers: [],
};

export default function ClientFormDialog({ open, onOpenChange, client, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [trafficManagers, setTrafficManagers] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      ...EMPTY_FORM,
      ...(client || {}),
      service_tags: Array.isArray(client?.service_tags) ? client.service_tags : [],
      traffic_managers: Array.isArray(client?.traffic_managers) ? client.traffic_managers : [],
    });
    base44.entities.User.filter({ role: 'traffic_manager' }, '-created_date', 200).then((users) => {
      setTrafficManagers(users || []);
    });
  }, [open, client]);

  const addTrafficManager = (email) => {
    const user = trafficManagers.find((u) => u.email === email);
    if (!user) return;
    if ((form.traffic_managers || []).some((tm) => tm.email === email)) return;
    setForm((f) => ({
      ...f,
      traffic_managers: [
        ...(f.traffic_managers || []),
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
    // Nettoyage : ne pas envoyer les champs non sérialisables
    delete payload.id;
    delete payload.created_date;
    delete payload.updated_date;
    delete payload.created_by;
    const saved = client?.id
      ? await base44.entities.Client.update(client.id, payload)
      : await base44.entities.Client.create(payload);
    setSaving(false);
    onSaved?.(saved);
    onOpenChange(false);
  };

  const availableTMs = trafficManagers.filter(
    (u) => !(form.traffic_managers || []).some((tm) => tm.email === u.email)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle>{client?.id ? 'Modifier le client' : 'Nouveau client'}</DialogTitle>
        <p className="text-xs text-muted-foreground -mt-1">
          Tous les champs sont optionnels — remplissez ceux qui s'appliquent.
        </p>

        {/* Taxonomies de service — toujours visibles en haut de la fiche */}
        <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
            Services activés
          </div>
          <ServiceTagsSelector
            value={form.service_tags}
            onChange={(tags) => setForm({ ...form, service_tags: tags })}
          />
        </div>

        <Accordion
          type="multiple"
          defaultValue={['identity']}
          className="w-full"
        >
          <AccordionItem value="identity">
            <AccordionTrigger className="text-sm font-medium">
              1 — Identité & Contact
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <IdentitySection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="company">
            <AccordionTrigger className="text-sm font-medium">
              2 — Entreprise
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <CompanySection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="marketing">
            <AccordionTrigger className="text-sm font-medium">
              3 — Marketing & Positionnement
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <MarketingSection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="sea">
            <AccordionTrigger className="text-sm font-medium">
              4 — Communication SEA
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <SEASection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="seo">
            <AccordionTrigger className="text-sm font-medium">
              5 — Communication SEO
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <SEOSection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="other">
            <AccordionTrigger className="text-sm font-medium">
              6 — Autres canaux
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <OtherChannelsSection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="platform">
            <AccordionTrigger className="text-sm font-medium">
              7 — Plateforme & Business model
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <PlatformSection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="analytics">
            <AccordionTrigger className="text-sm font-medium">
              8 — Trafic & Analytics
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <AnalyticsSection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="mission">
            <AccordionTrigger className="text-sm font-medium">
              9 — Objectifs de la mission
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <MissionSection form={form} setForm={setForm} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="team">
            <AccordionTrigger className="text-sm font-medium">
              👥 Traffic Managers affectés
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <div className="space-y-2">
                {(form.traffic_managers || []).length === 0 && (
                  <p className="text-xs text-muted-foreground italic">
                    Aucun Traffic Manager affecté pour le moment.
                  </p>
                )}
                {(form.traffic_managers || []).map((tm, idx) => (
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
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="notes">
            <AccordionTrigger className="text-sm font-medium">
              📝 Notes libres
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-4">
              <Textarea
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="min-h-[100px]"
                placeholder="Informations utiles, contexte, synthèse…"
              />
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <div className="flex justify-end gap-2 pt-3 sticky bottom-0 bg-background border-t border-border/40 -mx-6 px-6 pb-2 mt-2">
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