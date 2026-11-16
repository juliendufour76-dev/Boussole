import React, { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TICKET_TYPES, TICKET_PRIORITIES } from '@/lib/maintenance';
import { matchSites } from '@/lib/emailSiteMatch';
import useEmailAttachments from '@/hooks/useEmailAttachments';
import SiteMatchField from '@/components/email-ticket/SiteMatchField';
import EmailAttachmentsField from '@/components/email-ticket/EmailAttachmentsField';

function initialDescription(email) {
  const who = email.from_name ? `${email.from_name} <${email.from_email}>` : email.from_email;
  return `E-mail reçu de ${who}${email.date ? `, le ${email.date}` : ''} :\n\n${email.body_text || ''}`;
}

export default function EmailTicketForm({ email, sites, onCreated }) {
  const matches = useMemo(() => matchSites(sites, email.from_email), [sites, email.from_email]);
  const files = useEmailAttachments(email.attachments);
  const [form, setForm] = useState({
    site_id: matches[0]?.site.id || '',
    title: email.subject || '',
    type: 'bug',
    priority: 'medium',
    page_url: '',
    requester_name: email.from_name || '',
    requester_email: email.from_email || '',
    description: initialDescription(email),
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.site_id) return setError('Sélectionnez le site concerné.');
    if (!form.title.trim() || !form.requester_email.trim()) return setError("Le titre et l'e-mail du demandeur sont requis.");
    setSubmitting(true);
    try {
      const res = await base44.functions.invoke('createMaintenanceTicket', { ...form, attachments: files.attachments });
      if (!res.data?.success) throw new Error(res.data?.error || 'Erreur');
      onCreated(res.data);
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Création impossible');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-card p-6">
      <SiteMatchField sites={sites} matches={matches} value={form.site_id} onChange={set('site_id')} />
      <div className="space-y-2"><Label>Titre *</Label><Input value={form.title} onChange={set('title')} /></div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Type</Label>
          <Select value={form.type} onValueChange={set('type')}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{TICKET_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.icon} {t.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Priorité</Label>
          <Select value={form.priority} onValueChange={set('priority')}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{TICKET_PRIORITIES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2"><Label>Demandeur</Label><Input value={form.requester_name} onChange={set('requester_name')} /></div>
        <div className="space-y-2"><Label>E-mail du demandeur *</Label><Input type="email" value={form.requester_email} onChange={set('requester_email')} /></div>
      </div>
      <div className="space-y-2"><Label>URL de la page concernée</Label><Input value={form.page_url} onChange={set('page_url')} placeholder="https://…" /></div>
      <div className="space-y-2"><Label>Description</Label><Textarea rows={10} value={form.description} onChange={set('description')} /></div>
      <EmailAttachmentsField items={files.items} onAdd={files.addLocalFiles} onRemove={files.remove} />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={submitting || files.uploading} className="w-full">
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        {files.uploading ? 'Envoi des pièces jointes…' : 'Créer le ticket'}
      </Button>
    </form>
  );
}