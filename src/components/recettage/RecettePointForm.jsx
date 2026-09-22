import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Paperclip, Loader2, Send, Camera, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { TICKET_PRIORITIES } from '@/lib/maintenance';
import { RECETTE_TYPES, RECETTE_ENVIRONMENTS, detectBrowser, detectDevice } from '@/lib/recettage';
import CaptureScreenButton from '@/components/recettage/CaptureScreenButton';
import { MonitorSmartphone } from 'lucide-react';

// Formulaire de point de recettage — équipe (isAgency : choix du site et du dev assigné)
// ou client portail (siteId + accessToken).
export default function RecettePointForm({
  sites = null,
  siteId = null,
  accessToken = null,
  defaultEmail = '',
  defaultName = '',
  isAgency = false,
  onSubmitted,
}) {
  const [form, setForm] = useState({
    site_id: siteId || '',
    title: '',
    description: '',
    type: 'anomaly',
    priority: 'medium',
    environment: 'recettage',
    page_url: '',
    browser: '',
    device: '',
    assignee_email: '',
    assignee_name: '',
    requester_name: defaultName,
    requester_email: defaultEmail,
  });
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [assignableUsers, setAssignableUsers] = useState([]);

  useEffect(() => {
    if (!isAgency) return;
    base44.functions
      .invoke('listAssignableUsers', {})
      .then((res) => setAssignableUsers(res?.data?.users || []))
      .catch(() => {});
  }, [isAgency]);

  // Navigateur & appareil détectés automatiquement — l'utilisateur n'a rien à remplir.
  useEffect(() => {
    setForm((f) => ({
      ...f,
      browser: f.browser || detectBrowser(),
      device: f.device || detectDevice(),
    }));
  }, []);

  const uploadFiles = async (list) => {
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of list) {
        const res = await base44.integrations.Core.UploadFile({ file });
        if (res?.file_url) uploaded.push({ name: file.name, url: res.file_url });
      }
      setFiles((prev) => [...prev, ...uploaded]);
    } catch (err) {
      console.error('UploadFile failed:', err);
      setError("L'envoi d'une capture a échoué. Veuillez réessayer.");
    } finally {
      setUploading(false);
    }
  };

  const handleUpload = async (e) => {
    const list = Array.from(e.target.files || []);
    e.target.value = '';
    if (!list.length) return;
    await uploadFiles(list);
  };

  const handleScreenCapture = async (file) => {
    await uploadFiles([file]);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.title.trim()) {
      setError('Veuillez renseigner un titre.');
      return;
    }
    if (!form.site_id) {
      setError('Veuillez sélectionner un site.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await base44.functions.invoke('createRecettePoint', {
        ...form,
        access_token: accessToken || undefined,
        attachments: files,
      });
      const data = res?.data || {};
      if (data.success) {
        setForm((f) => ({ ...f, title: '', description: '', page_url: '' }));
        setFiles([]);
        onSubmitted?.(data);
      } else {
        setError(data.error || 'Une erreur est survenue.');
      }
    } catch (err) {
      const apiError = err?.response?.data?.error;
      setError(apiError || err?.message || "L'envoi a échoué. Merci de réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {isAgency && sites && !siteId && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Site *</label>
            <Select value={form.site_id} onValueChange={(v) => setForm({ ...form, site_id: v })}>
              <SelectTrigger className="h-10 mt-1">
                <SelectValue placeholder="Choisir un site" />
              </SelectTrigger>
              <SelectContent>
                {sites.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Dev assigné</label>
            <Select
              value={form.assignee_email || 'default'}
              onValueChange={(v) => {
                if (v === 'default') {
                  setForm({ ...form, assignee_email: '', assignee_name: '' });
                } else {
                  const u = assignableUsers.find((x) => x.email === v);
                  setForm({ ...form, assignee_email: v, assignee_name: u?.full_name || v });
                }
              }}
            >
              <SelectTrigger className="h-10 mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Dev référent du site (défaut)</SelectItem>
                {assignableUsers.map((u) => (
                  <SelectItem key={u.email} value={u.email}>
                    {u.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Type de point</label>
          <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
            <SelectTrigger className="h-10 mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RECETTE_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.icon} {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Priorité</label>
          <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
            <SelectTrigger className="h-10 mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TICKET_PRIORITIES.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Environnement</label>
          <Select
            value={form.environment}
            onValueChange={(v) => setForm({ ...form, environment: v })}
          >
            <SelectTrigger className="h-10 mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RECETTE_ENVIRONMENTS.map((env) => (
                <SelectItem key={env.value} value={env.value}>
                  {env.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground">Titre *</label>
        <Input
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="h-10 mt-1"
          placeholder="Ex: Texte du bouton tronqué sur mobile"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground">
          Navigateur &amp; appareil{' '}
          <span className="font-normal text-primary">
            — détectés automatiquement, vous n'avez rien à remplir
          </span>
        </label>
        <div className="h-10 mt-1 flex items-center gap-2 px-3 rounded-md border border-input bg-muted text-xs text-muted-foreground">
          <MonitorSmartphone className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {form.browser || '…'} · {form.device || '…'}
          </span>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground">URL de la page concernée</label>
        <Input
          type="url"
          value={form.page_url}
          onChange={(e) => setForm({ ...form, page_url: e.target.value })}
          className="h-10 mt-1"
          placeholder="https://…"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground">Description</label>
        <Textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="min-h-[110px] mt-1"
          placeholder="Décrivez précisément le point observé, les étapes pour le reproduire, le comportement attendu…"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground">Captures d'écran</label>
        <div className="mt-1 flex items-center gap-2">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 border border-border rounded-md text-xs hover:bg-muted">
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleUpload}
            />
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Paperclip className="w-3.5 h-3.5" />
            )}
            Ajouter
          </label>
          <CaptureScreenButton onCapture={handleScreenCapture} disabled={uploading} />
          <a
            href="https://www.awesomescreenshot.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            <Camera className="w-3 h-3" /> Outil de capture conseillé
          </a>
        </div>
        {files.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {files.map((f, i) => (
              <div key={i} className="relative">
                <img
                  src={f.url}
                  alt={f.name}
                  className="w-16 h-16 object-cover rounded-md border border-border/60"
                />
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow"
                  title="Retirer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="text-sm bg-destructive/10 text-destructive px-3 py-2 rounded-md">
          {error}
        </div>
      )}

      <Button type="submit" disabled={submitting} className="w-full h-11 gap-2">
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        Envoyer le point de recettage
      </Button>
    </form>
  );
}