import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ExternalLink, Loader2, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { RECETTE_STATUSES, recetteEnvironmentLabel } from '@/lib/recettage';
import { RecetteTypeBadge, RecetteStatusBadge } from './RecetteBadges';
import ScreenshotsView from './ScreenshotsView';

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Détail d'un point de recettage. Côté équipe (isAgency) : changement de statut,
// réassignation du dev, suppression (admin). Côté client : lecture seule.
export default function RecettePointDetail({
  point,
  site,
  isAgency = false,
  assignableUsers = [],
  canDelete = false,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [status, setStatus] = useState('todo');
  const [assigneeEmail, setAssigneeEmail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (point) {
      setStatus(point.status || 'todo');
      setAssigneeEmail(point.assignee_email || '');
    }
  }, [point?.id]);

  if (!point) return null;

  const save = async () => {
    const user = assignableUsers.find((u) => u.email === assigneeEmail);
    setSaving(true);
    try {
      // Vérification du rôle côté serveur (équipe ou recetteur assigné au site).
      const res = await base44.functions.invoke('updateRecettePoint', {
        point_id: point.id,
        status,
        assignee_email: assigneeEmail || '',
        assignee_name: user?.full_name || '',
      });
      const updated = res?.data?.point;
      if (updated) onUpdated?.(updated);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm('Supprimer ce point de recettage ?')) return;
    await base44.entities.RecettePoint.delete(point.id);
    onDeleted?.(point.id);
  };

  return (
    <Dialog open={!!point} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 flex-wrap pr-6">
            <span className="text-[11px] font-mono text-muted-foreground">
              #{point.point_number || '—'}
            </span>
            <RecetteTypeBadge type={point.type} />
            <RecetteStatusBadge status={point.status} />
          </DialogTitle>
        </DialogHeader>

        <div>
          <h3 className="text-lg font-semibold text-foreground leading-snug mb-3">
            {point.title}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs mb-4">
            <Meta label="Site" value={site?.name || '—'} />
            <Meta label="Environnement" value={recetteEnvironmentLabel(point.environment) || '—'} />
            <Meta label="Navigateur / appareil" value={[point.browser, point.device].filter(Boolean).join(' · ') || '—'} />
            <Meta label="Émetteur" value={point.requester_name || point.requester_email || '—'} />
            <Meta label="Dev assigné" value={point.assignee_name || point.assignee_email || '—'} />
            <Meta label="Créé le" value={formatDate(point.created_date)} />
            {point.page_url && (
              <div className="sm:col-span-2">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
                  Page
                </div>
                <a
                  href={point.page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline break-all inline-flex items-center gap-1"
                >
                  {point.page_url} <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            )}
          </div>

          {point.description && (
            <div className="rounded-xl bg-muted/50 border border-border/50 p-3 text-sm text-foreground whitespace-pre-wrap mb-4">
              {point.description}
            </div>
          )}

          {point.attachments?.length > 0 && (
            <div className="mb-4">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">
                Captures d'écran
              </div>
              <ScreenshotsView attachments={point.attachments} />
            </div>
          )}

          {isAgency && (
            <div className="rounded-xl border border-border/60 p-3 space-y-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Traitement
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Statut</label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="h-9 mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RECETTE_STATUSES.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Dev assigné</label>
                  <Select value={assigneeEmail || 'none'} onValueChange={setAssigneeEmail}>
                    <SelectTrigger className="h-9 mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Non assigné</SelectItem>
                      {assignableUsers.map((u) => (
                        <SelectItem key={u.email} value={u.email}>
                          {u.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                {canDelete ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive gap-1.5"
                    onClick={remove}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Supprimer
                  </Button>
                ) : (
                  <span />
                )}
                <Button size="sm" onClick={save} disabled={saving} className="gap-2">
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Enregistrer
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Meta({ label, value }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
        {label}
      </div>
      <div className="text-foreground">{value}</div>
    </div>
  );
}