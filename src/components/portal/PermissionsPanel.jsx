import React, { useMemo, useState } from 'react';
import { Lock, ShieldCheck, LogOut, Eye, EyeOff, Users, Crown, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { unlockAdmin, lockAdmin } from '@/lib/permissions';

export default function PermissionsPanel({ tasks, isAdmin, onAdminChange, identity }) {
  const [pwd, setPwd] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (unlockAdmin(pwd)) {
      setPwd('');
      setError('');
      onAdminChange(true);
    } else {
      setError('Mot de passe incorrect.');
    }
  };

  const handleLock = () => {
    lockAdmin();
    onAdminChange(false);
  };

  // Build the list of unique assignees from tasks
  const assignees = useMemo(() => {
    const map = new Map();
    tasks.forEach((t) => {
      if (!t.assignee_email) return;
      const k = t.assignee_email.toLowerCase();
      if (!map.has(k)) {
        map.set(k, {
          email: t.assignee_email,
          name: t.assignee_name || t.assignee_email,
          avatar: t.assignee_avatar_url,
          tasks: 0,
        });
      }
      map.get(k).tasks += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.tasks - a.tasks);
  }, [tasks]);

  if (!isAdmin) {
    return (
      <div>
        <h2 className="font-serif text-2xl text-foreground mb-1">Permissions</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Espace réservé à l'administrateur du projet.
        </p>
        <form
          onSubmit={submit}
          className="bg-card border border-border rounded-2xl p-8 max-w-md"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
              <Lock className="w-4 h-4 text-accent-foreground" />
            </div>
            <div>
              <div className="font-medium text-foreground">Accès protégé</div>
              <div className="text-xs text-muted-foreground">
                Saisissez le mot de passe administrateur.
              </div>
            </div>
          </div>
          <div className="relative">
            <Input
              type={show ? 'text' : 'password'}
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              placeholder="Mot de passe"
              className="h-11 pr-10"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              tabIndex={-1}
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md mt-3">
              {error}
            </div>
          )}
          <Button type="submit" className="w-full mt-4 h-11">
            Déverrouiller
          </Button>
          <p className="text-[11px] text-muted-foreground mt-4 leading-relaxed">
            Sans ce mot de passe, vous accédez au portail en mode <strong>invité</strong> :
            seules les tâches qui vous sont assignées sont modifiables (validation, commentaires,
            pièces jointes).
          </p>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-1">
        <h2 className="font-serif text-2xl text-foreground">Permissions</h2>
        <Button variant="outline" size="sm" onClick={handleLock} className="gap-2">
          <LogOut className="w-3.5 h-3.5" /> Quitter le mode admin
        </Button>
      </div>
      <p className="text-sm text-muted-foreground mb-6">
        Vous êtes connecté en mode administrateur — vous pouvez tout modifier.
      </p>

      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand/15 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-brand" />
          </div>
          <div className="flex-1">
            <div className="font-medium text-foreground flex items-center gap-2">
              Mode administrateur
              <Crown className="w-3.5 h-3.5 text-gold" />
            </div>
            <div className="text-xs text-muted-foreground">
              {identity?.email
                ? `Session ouverte avec ${identity.email}`
                : 'Session admin active'}
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3 text-xs uppercase tracking-wider text-muted-foreground">
          <Users className="w-3.5 h-3.5" /> Responsables invités
          <span className="font-mono">({assignees.length})</span>
        </div>
        {assignees.length === 0 ? (
          <p className="text-sm text-muted-foreground italic bg-muted/40 rounded-xl p-4">
            Aucun responsable n'a été assigné à une tâche pour l'instant.
          </p>
        ) : (
          <ul className="bg-card border border-border rounded-2xl divide-y divide-border overflow-hidden">
            {assignees.map((a) => {
              const initials = a.name
                .split(' ')
                .map((s) => s[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              return (
                <li key={a.email} className="flex items-center gap-4 px-5 py-4">
                  {a.avatar ? (
                    <img
                      src={a.avatar}
                      alt=""
                      className="w-9 h-9 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-secondary text-secondary-foreground text-xs font-medium flex items-center justify-center">
                      {initials}
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-foreground truncate">{a.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{a.email}</div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <UserCheck className="w-3.5 h-3.5" />
                    Responsable
                  </div>
                  <div className="text-xs font-mono text-muted-foreground">
                    {a.tasks} tâche{a.tasks > 1 ? 's' : ''}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-[11px] text-muted-foreground mt-4 leading-relaxed">
          Pour modifier les responsables, ouvrez la tâche concernée dans l'onglet « Tâches » et
          changez l'assignation. Les responsables accèdent au portail via le même lien : sans
          mot de passe, ils ne peuvent que valider leurs propres tâches, commenter et attacher
          des fichiers.
        </p>
      </div>
    </div>
  );
}