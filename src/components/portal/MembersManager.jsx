import React, { useState } from 'react';
import { Users, UserPlus, Trash2, Crown, Slack, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ROLES } from '@/lib/permissions';

function initials(name = '') {
  return name
    .split(' ')
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function MembersManager({ project, onSave }) {
  const members = project.members || [];
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('edit');
  const [expandedEmail, setExpandedEmail] = useState(null);

  const updateMembers = (next) => onSave?.({ members: next });

  const addMember = (e) => {
    e?.preventDefault?.();
    const email = newEmail.trim().toLowerCase();
    if (!email) return;
    if (members.some((m) => (m.email || '').toLowerCase() === email)) return;
    const next = [...members, { email, name: newName.trim() || email, role: newRole }];
    updateMembers(next);
    setNewEmail('');
    setNewName('');
    setNewRole('edit');
  };

  const updateMember = (email, patch) => {
    updateMembers(members.map((m) => (m.email === email ? { ...m, ...patch } : m)));
  };

  const removeMember = (email) => {
    if (!confirm('Retirer ce membre du projet ?')) return;
    updateMembers(members.filter((m) => m.email !== email));
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3 text-xs uppercase tracking-wider text-muted-foreground">
        <Users className="w-3.5 h-3.5" /> Membres du projet
        <span className="font-mono">({members.length})</span>
      </div>

      {/* Add member form */}
      <form
        onSubmit={addMember}
        className="bg-card border border-border rounded-2xl p-4 mb-4 grid grid-cols-1 md:grid-cols-[1fr_1fr_140px_auto] gap-2 items-end"
      >
        <div>
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            E-mail
          </label>
          <Input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="prenom@exemple.com"
            className="mt-1 h-9"
            required
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Nom (optionnel)
          </label>
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Marie Dupont"
            className="mt-1 h-9"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Rôle
          </label>
          <Select value={newRole} onValueChange={setNewRole}>
            <SelectTrigger className="mt-1 h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(ROLES).map(([k, r]) => (
                <SelectItem key={k} value={k}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" size="sm" className="gap-1.5">
          <UserPlus className="w-3.5 h-3.5" /> Ajouter
        </Button>
      </form>

      {/* Members list */}
      {members.length === 0 ? (
        <p className="text-sm text-muted-foreground italic bg-muted/40 rounded-xl p-4">
          Aucun membre. Ajoutez les responsables qui doivent accéder à ce projet.
        </p>
      ) : (
        <ul className="bg-card border border-border rounded-2xl divide-y divide-border overflow-hidden">
          {members.map((m) => {
            const expanded = expandedEmail === m.email;
            return (
              <li key={m.email} className="flex flex-col">
                <div className="flex items-center gap-3 px-4 py-3">
                  <span className="w-9 h-9 rounded-full bg-secondary text-secondary-foreground text-xs font-medium flex items-center justify-center shrink-0">
                    {initials(m.name || m.email)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-foreground truncate flex items-center gap-1.5">
                      {m.name || m.email}
                      {m.role === 'admin' && <Crown className="w-3 h-3 text-gold" />}
                      {m.slack_webhook_url && (
                        <Slack className="w-3 h-3 text-muted-foreground" title="Slack configuré" />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">{m.email}</div>
                  </div>
                  <Select value={m.role} onValueChange={(v) => updateMember(m.email, { role: v })}>
                    <SelectTrigger className="h-8 w-[120px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(ROLES).map(([k, r]) => (
                        <SelectItem key={k} value={k} className="text-xs">
                          <div>
                            <div>{r.label}</div>
                            <div className="text-[10px] text-muted-foreground">{r.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <button
                    onClick={() => setExpandedEmail(expanded ? null : m.email)}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition"
                    title="Notifications"
                  >
                    {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => removeMember(m.email)}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                    title="Retirer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {expanded && (
                  <div className="px-4 pb-4 pt-1 bg-muted/30 border-t border-border">
                    <label className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Slack className="w-3 h-3" /> Webhook Slack (optionnel)
                    </label>
                    <Input
                      type="url"
                      value={m.slack_webhook_url || ''}
                      onChange={(e) => updateMember(m.email, { slack_webhook_url: e.target.value })}
                      placeholder="https://hooks.slack.com/services/…"
                      className="mt-1 h-9 font-mono text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                      Le membre crée un{' '}
                      <a
                        href="https://api.slack.com/messaging/webhooks"
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-foreground"
                      >
                        webhook entrant Slack
                      </a>{' '}
                      sur son workspace et colle l'URL ici. Il recevra les notifications de tâches
                      dans le canal qu'il a choisi.
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-[11px] text-muted-foreground mt-3 leading-relaxed">
        Les membres accèdent au portail via le même lien (domaine du projet) en s'identifiant
        avec leur e-mail. Le rôle est appliqué automatiquement.
      </p>
    </div>
  );
}