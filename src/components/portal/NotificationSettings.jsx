import React, { useState, useEffect } from 'react';
import { Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function NotificationSettings({ project, onSave }) {
  const [email, setEmail] = useState(project.notification_email || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEmail(project.notification_email || '');
  }, [project.notification_email]);

  const dirty = (email || '') !== (project.notification_email || '');

  const handleSave = async () => {
    setSaving(true);
    await onSave?.({ notification_email: email.trim() || null });
    setSaving(false);
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5 mb-6">
      <div className="flex items-center gap-2 mb-1">
        <Mail className="w-4 h-4 text-muted-foreground" />
        <h3 className="font-medium text-foreground">Notifications e-mail</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Adresse utilisée comme nom d'expéditeur et reply-to pour les notifications du projet
        (assignations, changements de date…).
      </p>
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
        <div className="flex-1">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            E-mail d'expédition
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="studio@monagence.com"
            className="mt-1 h-9"
          />
        </div>
        <Button onClick={handleSave} disabled={!dirty || saving} size="sm">
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </div>
    </div>
  );
}