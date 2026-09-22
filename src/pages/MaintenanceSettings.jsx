import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Slack, Save, Bot, Mail, Eye } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import MaintenanceShell from '@/components/maintenance/MaintenanceShell';
import EmailPreviewDialog from '@/components/maintenance/EmailPreviewDialog';
import ExtensionApiKeyCard from '@/components/maintenance/ExtensionApiKeyCard';

export default function MaintenanceSettings() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) navigate('/connexion', { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    base44.entities.MaintenanceSettings.list().then((list) => {
      setSettings(list[0] || {
        slack_webhook_url: '',
        slack_channel_label: '',
        slack_bot_channel_id: '',
        slack_bot_username: 'Pump up Maintenance',
        slack_bot_icon_emoji: ':wrench:',
      });
      setLoading(false);
    });
  }, [isAuthenticated]);

  const save = async () => {
    setSaving(true);
    const payload = {
      slack_webhook_url: settings.slack_webhook_url || null,
      slack_channel_label: settings.slack_channel_label || null,
      slack_bot_channel_id: settings.slack_bot_channel_id || null,
      slack_recette_channel_id: settings.slack_recette_channel_id || null,
      slack_bot_username: settings.slack_bot_username || null,
      slack_bot_icon_emoji: settings.slack_bot_icon_emoji || null,
    };
    if (settings.id) {
      const updated = await base44.entities.MaintenanceSettings.update(settings.id, payload);
      setSettings(updated);
    } else {
      const created = await base44.entities.MaintenanceSettings.create({
        ...payload,
        public_form_enabled: true,
        next_ticket_number: 1,
      });
      setSettings(created);
    }
    setSaving(false);
    toast({ title: 'Réglages sauvegardés' });
  };

  if (isLoadingAuth || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const publicUrl = `${window.location.origin}/maintenance/nouveau-ticket`;

  return (
    <MaintenanceShell>
      <div className="max-w-3xl">
        <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-1">
          Maintenance Pump up
        </div>
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-8">Réglages</h1>

        <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-4 mb-6">
          <div className="flex items-center gap-2 text-foreground font-medium">
            <Slack className="w-4 h-4" /> Notifications Slack
          </div>
          <p className="text-xs text-muted-foreground">
            Webhook entrant Slack qui sera appelé à chaque nouveau ticket et chaque réponse client.
            Configurez-le dans Slack via « Apps → Incoming Webhooks ».
          </p>
          <div>
            <label className="text-xs font-medium text-muted-foreground">URL du webhook</label>
            <Input
              value={settings?.slack_webhook_url || ''}
              onChange={(e) => setSettings({ ...settings, slack_webhook_url: e.target.value })}
              placeholder="https://hooks.slack.com/services/…"
              className="h-10 mt-1 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Label du canal (info)</label>
            <Input
              value={settings?.slack_channel_label || ''}
              onChange={(e) => setSettings({ ...settings, slack_channel_label: e.target.value })}
              placeholder="#support-maintenance"
              className="h-10 mt-1"
            />
          </div>
          <Button onClick={save} disabled={saving} className="gap-2">
            <Save className="w-4 h-4" /> Enregistrer
          </Button>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-4 mb-6">
          <div className="flex items-center gap-2 text-foreground font-medium">
            <Bot className="w-4 h-4" /> Slack Bot — Pump up Maintenance
          </div>
          <p className="text-xs text-muted-foreground">
            Le bot publie automatiquement <strong>chaque nouveau ticket client</strong> et un{' '}
            <strong>résumé hebdomadaire</strong> des tickets terminés (chaque lundi 9h) dans le canal indiqué.
            Pour un canal privé, invitez le bot avec <code className="text-[11px] bg-muted px-1 rounded">/invite @Pump up Maintenance</code>.
          </p>
          <div>
            <label className="text-xs font-medium text-muted-foreground">ID du canal Slack</label>
            <Input
              value={settings?.slack_bot_channel_id || ''}
              onChange={(e) => setSettings({ ...settings, slack_bot_channel_id: e.target.value })}
              placeholder="C0123ABCDEF"
              className="h-10 mt-1 font-mono text-xs"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Récupérez l'ID en cliquant sur le canal dans Slack → en bas du panneau d'infos.
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">ID du canal dédié au recettage</label>
            <Input
              value={settings?.slack_recette_channel_id || ''}
              onChange={(e) => setSettings({ ...settings, slack_recette_channel_id: e.target.value })}
              placeholder="C0123ABCDEF (si vide : canal des tickets)"
              className="h-10 mt-1 font-mono text-xs"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Les points de recettage sont publiés dans ce canal ; s'il est vide, le canal des tickets est utilisé.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Nom affiché du bot</label>
              <Input
                value={settings?.slack_bot_username || ''}
                onChange={(e) => setSettings({ ...settings, slack_bot_username: e.target.value })}
                placeholder="Pump up Maintenance"
                className="h-10 mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Emoji icône</label>
              <Input
                value={settings?.slack_bot_icon_emoji || ''}
                onChange={(e) => setSettings({ ...settings, slack_bot_icon_emoji: e.target.value })}
                placeholder=":wrench:"
                className="h-10 mt-1"
              />
            </div>
          </div>
          <Button onClick={save} disabled={saving} className="gap-2">
            <Save className="w-4 h-4" /> Enregistrer
          </Button>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-4 mb-6">
          <div className="flex items-center gap-2 text-foreground font-medium">
            <Mail className="w-4 h-4" /> E-mail de clôture automatique
          </div>
          <p className="text-xs text-muted-foreground">
            Lorsqu'un ticket passe au statut <strong>« Validé · archivé »</strong>, un e-mail
            récapitulatif est automatiquement envoyé à l'émetteur (l'adresse renseignée dans le
            formulaire) pour l'informer de la clôture du ticket.
          </p>
          <Button variant="outline" onClick={() => setPreviewOpen(true)} className="gap-2">
            <Eye className="w-4 h-4" /> Prévisualiser l'e-mail
          </Button>
        </div>

        <ExtensionApiKeyCard />

        <div className="rounded-2xl border border-border/60 bg-card p-6">
          <div className="text-foreground font-medium mb-2">Formulaire public</div>
          <p className="text-xs text-muted-foreground mb-3">
            URL à transmettre aux clients pour soumettre un ticket sans se connecter. Le ticket
            sera relié automatiquement par e-mail au site correspondant.
          </p>
          <div className="rounded-md bg-muted p-3 text-xs font-mono break-all">{publicUrl}</div>
        </div>
      </div>

      <EmailPreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        functionName="previewTicketClosedEmail"
        payload={{}}
        title="E-mail de clôture de ticket"
        description="Aperçu généré avec un ticket d'exemple. Aucun e-mail n'est envoyé."
      />
    </MaintenanceShell>
  );
}