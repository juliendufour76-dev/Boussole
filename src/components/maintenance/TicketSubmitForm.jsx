import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Paperclip, X, Loader2, Send, Camera, UserCog } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { TICKET_TYPES, TICKET_PRIORITIES } from '@/lib/maintenance';
import { useAuth } from '@/lib/AuthContext';

const DEFAULT_ASSIGNEE_EMAIL = 'vincent.hebert@pumpup.fr';
const DEFAULT_ASSIGNEE_NAME = 'Vincent Hébert';

export default function TicketSubmitForm({
  defaultEmail = '',
  defaultName = '',
  siteId = null,
  showRgpd = true,
  forceRequesterFields = false,
  onSubmitted,
}) {
  const { user } = useAuth() || {};
  const isTechnician = user?.role === 'admin' || user?.role === 'developpeur';

  const [form, setForm] = useState({
    requester_name: defaultName,
    requester_email: defaultEmail,
    type: 'bug',
    title: '',
    description: '',
    page_url: '',
    priority: 'medium',
    assignee_email: DEFAULT_ASSIGNEE_EMAIL,
    assignee_name: DEFAULT_ASSIGNEE_NAME,
  });
  const [technicians, setTechnicians] = useState([]);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [accepted, setAccepted] = useState(!showRgpd);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Charge la liste des techniciens (admins + développeurs) uniquement pour les rôles autorisés.
  useEffect(() => {
    if (!isTechnician) return;
    (async () => {
      try {
        const res = await base44.functions.invoke('listAssignableUsers', {});
        const users = res?.data?.users || [];
        setTechnicians(users);
        const match = users.find((u) => u.email === DEFAULT_ASSIGNEE_EMAIL);
        if (match) {
          setForm((f) => ({ ...f, assignee_email: match.email, assignee_name: match.full_name }));
        }
      } catch (err) {
        console.error('listAssignableUsers failed:', err);
      }
    })();
  }, [isTechnician]);

  const handleUpload = async (e) => {
    const list = Array.from(e.target.files || []);
    if (!list.length) return;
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
      setError("L'envoi d'une pièce jointe a échoué. Veuillez réessayer.");
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.title.trim() || !form.requester_email.trim()) {
      setError('Veuillez remplir au moins un titre et votre e-mail.');
      return;
    }
    if (showRgpd && !accepted) {
      setError("Merci d'accepter les conditions de confidentialité.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await base44.functions.invoke('createMaintenanceTicket', {
        ...form,
        site_id: siteId || undefined,
        attachments: files,
      });
      const data = res?.data || {};
      if (data.success) {
        onSubmitted?.(data);
      } else {
        setError(data.error || 'Une erreur est survenue.');
      }
    } catch (err) {
      // Capture les erreurs réseau / 401 / 5xx pour que le bouton se débloque
      // et que l'utilisateur public voit un message clair.
      const status = err?.response?.status || err?.status;
      const apiError = err?.response?.data?.error;
      if (apiError) {
        setError(apiError);
      } else if (status === 401 || status === 403) {
        setError(
          "Le service de tickets est temporairement indisponible. Merci de réessayer dans un instant ou de contacter support@pumpup.fr."
        );
      } else {
        setError(
          err?.message ||
            "L'envoi de votre demande a échoué. Merci de réessayer ou de contacter support@pumpup.fr."
        );
      }
      console.error('createMaintenanceTicket failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {(!siteId || forceRequesterFields) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Votre nom</label>
            <Input
              value={form.requester_name}
              onChange={(e) => setForm({ ...form, requester_name: e.target.value })}
              className="h-10 mt-1"
              placeholder="Nom et prénom"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Votre e-mail *</label>
            <Input
              type="email"
              required
              value={form.requester_email}
              onChange={(e) => setForm({ ...form, requester_email: e.target.value })}
              className="h-10 mt-1"
              placeholder="vous@exemple.com"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Type de demande</label>
          <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
            <SelectTrigger className="h-10 mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TICKET_TYPES.map((t) => (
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
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground">Titre *</label>
        <Input
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="h-10 mt-1"
          placeholder="Ex: Erreur 500 sur la page contact"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground">Description</label>
        <Textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="min-h-[120px] mt-1"
          placeholder="Décrivez en détail le besoin ou le problème rencontré…"
        />
      </div>

      {isTechnician && (
        <div>
          <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <UserCog className="w-3.5 h-3.5" />
            Technicien assigné
          </label>
          <Select
            value={form.assignee_email}
            onValueChange={(v) => {
              const t = technicians.find((u) => u.email === v);
              setForm({
                ...form,
                assignee_email: v,
                assignee_name: t?.full_name || v,
              });
            }}
          >
            <SelectTrigger className="h-10 mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {technicians.length === 0 && (
                <SelectItem value={DEFAULT_ASSIGNEE_EMAIL}>{DEFAULT_ASSIGNEE_NAME}</SelectItem>
              )}
              {technicians.map((u) => (
                <SelectItem key={u.email} value={u.email}>
                  {u.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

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
        <label className="text-xs font-medium text-muted-foreground">Pièces jointes</label>
        <div className="mt-1 flex items-center gap-2">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 border border-border rounded-md text-xs hover:bg-muted">
            <input type="file" multiple className="hidden" onChange={handleUpload} />
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Paperclip className="w-3.5 h-3.5" />}
            Ajouter
          </label>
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
          <div className="mt-2 flex flex-wrap gap-1.5">
            {files.map((f, i) => (
              <div
                key={i}
                className="flex items-center gap-1 text-[11px] bg-muted px-2 py-1 rounded-md"
              >
                <Paperclip className="w-3 h-3" />
                <span className="truncate max-w-[200px]">{f.name}</span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showRgpd && (
        <label className="flex items-start gap-2 text-[11px] text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            J'accepte que mes informations soient utilisées pour traiter ma demande, conformément à
            la politique de confidentialité.
          </span>
        </label>
      )}

      {error && (
        <div className="text-sm bg-destructive/10 text-destructive px-3 py-2 rounded-md">
          {error}
        </div>
      )}

      <Button type="submit" disabled={submitting} className="w-full h-11 gap-2">
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        Envoyer la demande
      </Button>
    </form>
  );
}