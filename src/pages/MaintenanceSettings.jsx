import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Slack, Save } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import MaintenanceShell from '@/components/maintenance/MaintenanceShell';

export default function MaintenanceSettings() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) navigate('/connexion', { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    base44.entities.MaintenanceSettings.list().then((list) => {
      setSettings(list[0] || { slack_webhook_url: '', slack_channel_label: '' });
      setLoading(false);
    });
  }, [isAuthenticated]);

  const save = async () => {
    setSaving(true);
    if (settings.id) {
      const updated = await base44.entities.MaintenanceSettings.update(settings.id, {
        slack_webhook_url: settings.slack_webhook_url || null,
        slack_channel_label: settings.slack_channel_label || null,
      });
      setSettings(updated);
    } else {
      const created = await base44.entities.MaintenanceSettings.create({
        slack_webhook_url: settings.slack_webhook_url || null,
        slack_channel_label: settings.slack_channel_label || null,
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
      <div className="px-8 py-8 max-w-3xl">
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

        <div className="rounded-2xl border border-border/60 bg-card p-6">
          <div className="text-foreground font-medium mb-2">Formulaire public</div>
          <p className="text-xs text-muted-foreground mb-3">
            URL à transmettre aux clients pour soumettre un ticket sans se connecter. Le ticket
            sera relié automatiquement par e-mail au site correspondant.
          </p>
          <div className="rounded-md bg-muted p-3 text-xs font-mono break-all">{publicUrl}</div>
        </div>
      </div>
    </MaintenanceShell>
  );
}