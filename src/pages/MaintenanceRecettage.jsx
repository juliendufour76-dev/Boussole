import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, ClipboardCheck, Camera, Share2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import MaintenanceShell from '@/components/maintenance/MaintenanceShell';
import RecettePointForm from '@/components/recettage/RecettePointForm';
import RecettePointDetail from '@/components/recettage/RecettePointDetail';
import { RecetteTypeBadge, RecetteStatusBadge } from '@/components/recettage/RecetteBadges';
import ScreenshotsView from '@/components/recettage/ScreenshotsView';
import ShareRecetteFormDialog from '@/components/recettage/ShareRecetteFormDialog';
import { RECETTE_STATUSES, recetteEnvironmentLabel } from '@/lib/recettage';

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function MaintenanceRecettage() {
  const { user } = useAuth();
  // Rôle « recetteur » : périmètre limité aux sites assignés (via fonction serveur).
  const isRecetteur = user?.role === 'recetteur';
  const [sites, setSites] = useState([]);
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [activePoint, setActivePoint] = useState(null);
  const [assignableUsers, setAssignableUsers] = useState([]);

  useEffect(() => {
    if (isRecetteur) {
      // Recetteur : sites assignés + leurs points uniquement (filtrage serveur).
      base44.functions
        .invoke('listRecetteurData', {})
        .then((res) => {
          setSites(res?.data?.sites || []);
          setPoints(res?.data?.points || []);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      Promise.all([
        base44.entities.Site.list('-updated_date', 200),
        base44.entities.RecettePoint.list('-created_date', 500),
      ]).then(([s, p]) => {
        setSites(s);
        setPoints(p);
        setLoading(false);
      });
    }
    base44.functions
      .invoke('listAssignableUsers', {})
      .then((res) => setAssignableUsers(res?.data?.users || []))
      .catch(() => {});
  }, [isRecetteur]);

  // Temps réel : création / modification / suppression de points.
  useEffect(() => {
    // Le recetteur n'a pas de lecture directe des points (RLS) — pas d'abonnement temps réel.
    if (isRecetteur) return;
    const unsub = base44.entities.RecettePoint.subscribe((event) => {
      if (event.type === 'create') setPoints((prev) => [event.data, ...prev]);
      else if (event.type === 'update')
        setPoints((prev) => prev.map((p) => (p.id === event.id ? event.data : p)));
      else if (event.type === 'delete')
        setPoints((prev) => prev.filter((p) => p.id !== event.id));
    });
    return unsub;
  }, [isRecetteur]);

  // Ouvre directement un point via ?point=<id> (liens Slack).
  useEffect(() => {
    if (!points.length || activePoint) return;
    const id = new URLSearchParams(window.location.search).get('point');
    if (id) {
      const found = points.find((p) => p.id === id);
      if (found) setActivePoint(found);
    }
  }, [points, activePoint]);

  const siteById = useMemo(
    () => Object.fromEntries(sites.map((s) => [s.id, s])),
    [sites]
  );

  const filtered = useMemo(() => {
    return points.filter((p) => {
      if (siteFilter !== 'all' && p.site_id !== siteFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        String(p.point_number || '').includes(q) ||
        (siteById[p.site_id]?.name || '').toLowerCase().includes(q)
      );
    });
  }, [points, siteById, search, siteFilter, statusFilter]);

  const countByStatus = (value) => points.filter((p) => p.status === value).length;

  if (loading) {
    return (
      <MaintenanceShell>
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
        </div>
      </MaintenanceShell>
    );
  }

  return (
    <MaintenanceShell>
      <div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-end justify-between gap-4 flex-wrap mb-8">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-1">
                Maintenance Pump up
              </div>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
                Recettage
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {points.length} point{points.length > 1 ? 's' : ''} · {countByStatus('todo')} à
                traiter · {countByStatus('validated')} validé{countByStatus('validated') > 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!isRecetteur && (
                <Button variant="outline" onClick={() => setShareOpen(true)} className="gap-2 rounded-full">
                  <Share2 className="w-4 h-4" /> Partager le formulaire
                </Button>
              )}
              <Button onClick={() => setCreateOpen(true)} className="gap-2 rounded-full">
                <Plus className="w-4 h-4" /> Nouveau point
              </Button>
            </div>
          </div>

          {/* Filtres */}
          {points.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap mb-6">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un point, un site…"
                  className="pl-9 h-10 rounded-xl border-0 bg-card"
                />
              </div>
              <Select value={siteFilter} onValueChange={setSiteFilter}>
                <SelectTrigger className="h-10 w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les sites</SelectItem>
                  {sites.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10 w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  {RECETTE_STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {points.length === 0 ? (
            <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
              <ClipboardCheck className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2 text-foreground">
                Aucun point de recettage
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mb-4">
                Les points remontés par vos clients ou par l'équipe pendant la reprise d'un site
                apparaîtront ici.
              </p>
              <Button onClick={() => setCreateOpen(true)} className="gap-2 rounded-full">
                <Plus className="w-4 h-4" /> Créer un premier point
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
              <p className="text-sm text-muted-foreground">
                Aucun point ne correspond à ces critères.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setActivePoint(p)}
                  className="text-left rounded-2xl bg-card/30 backdrop-blur-md border border-border/50 p-5 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 transition cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 flex-wrap mb-2">
                    <span className="text-[10px] font-mono text-muted-foreground">
                      #{p.point_number || '—'}
                    </span>
                    <RecetteTypeBadge type={p.type} />
                    <RecetteStatusBadge status={p.status} />
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {formatDate(p.created_date)}
                    </span>
                  </div>
                  <h3 className="font-semibold text-foreground leading-snug mb-1.5">{p.title}</h3>
                  <div className="text-[11px] text-muted-foreground space-y-0.5 mb-3">
                    <div>{siteById[p.site_id]?.name || 'Site supprimé'}</div>
                    <div>
                      {recetteEnvironmentLabel(p.environment)}
                      {(p.browser || p.device) && (
                        <span> · {[p.browser, p.device].filter(Boolean).join(' / ')}</span>
                      )}
                    </div>
                    <div className="truncate">
                      {p.requester_name || 'Équipe'} → {p.assignee_name || 'non assigné'}
                    </div>
                  </div>
                  {p.attachments?.length > 0 && (
                    <div className="flex items-start gap-2">
                      <div className="flex-1">
                        <ScreenshotsView attachments={p.attachments} />
                      </div>
                      {p.attachments.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground shrink-0">
                          <Camera className="w-3 h-3" /> {p.attachments.length}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouveau point de recettage</DialogTitle>
          </DialogHeader>
          <RecettePointForm
            sites={sites}
            isAgency
            onSubmitted={() => setCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <ShareRecetteFormDialog open={shareOpen} onOpenChange={setShareOpen} sites={sites} />

      <RecettePointDetail
        point={activePoint}
        site={activePoint ? siteById[activePoint.site_id] : null}
        isAgency
        assignableUsers={assignableUsers}
        canDelete={user?.role === 'admin'}
        onClose={() => setActivePoint(null)}
        onUpdated={(p) => {
          setPoints((prev) => prev.map((x) => (x.id === p.id ? p : x)));
          setActivePoint(p);
        }}
        onDeleted={(id) => {
          setPoints((prev) => prev.filter((x) => x.id !== id));
          setActivePoint(null);
        }}
      />
    </MaintenanceShell>
  );
}