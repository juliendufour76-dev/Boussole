import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Search, LayoutGrid, ListFilter, History } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import MaintenanceShell from '@/components/maintenance/MaintenanceShell';
import TicketKanban from '@/components/maintenance/TicketKanban.jsx';
import TicketDetailDrawer from '@/components/maintenance/TicketDetailDrawer';
import TicketSubmitForm from '@/components/maintenance/TicketSubmitForm';
import TicketsHistory from '@/components/maintenance/TicketsHistory';
import CompleteTicketDialog from '@/components/maintenance/CompleteTicketDialog';
import DeveloperStats from '@/components/maintenance/DeveloperStats';
import { formatMinutes } from '@/lib/ticketTime';

export default function MaintenanceTickets() {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState('all');
  const [activeTicket, setActiveTicket] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [view, setView] = useState('kanban'); // kanban | history
  const [mineOnly, setMineOnly] = useState(false);
  const [completing, setCompleting] = useState(null);
  const [launching, setLaunching] = useState(null); // { id, fromStatus }
  const [statsKey, setStatsKey] = useState(0);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) navigate('/connexion', { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);

  const load = async () => {
    setLoading(true);
    const [t, s] = await Promise.all([
      base44.entities.Ticket.list('-created_date', 500),
      base44.entities.Site.list('-updated_date', 200),
    ]);
    setTickets(t);
    setSites(s);
    setLoading(false);
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    load();
    const unsub = base44.entities.Ticket.subscribe((event) => {
      if (event.type === 'create') setTickets((prev) => [event.data, ...prev]);
      else if (event.type === 'update')
        setTickets((prev) => prev.map((t) => (t.id === event.id ? event.data : t)));
      else if (event.type === 'delete')
        setTickets((prev) => prev.filter((t) => t.id !== event.id));
    });
    return unsub;
  }, [isAuthenticated]);

  // Le Kanban masque les tickets validés (archivés) — ils restent accessibles via la fiche site.
  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (t.status === 'validated' && t.id !== launching?.id) return false;
      if (siteFilter !== 'all' && t.site_id !== siteFilter) return false;
      if (mineOnly && t.assignee_email !== user?.email) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        String(t.ticket_number || '').includes(q)
      );
    });
  }, [tickets, search, siteFilter, mineOnly, launching, user]);

  // Clôture : la requête part pendant que la carte décolle ; en cas d'erreur, la carte revient.
  const confirmComplete = async (minutes) => {
    const t = completing;
    setCompleting(null);
    setLaunching({ id: t.id, fromStatus: t.status });
    const patch = { status: 'validated', intervention_duration_minutes: minutes };
    if (!t.assignee_email && user) {
      patch.assignee_email = user.email;
      patch.assignee_name = user.full_name || user.email;
    }
    const res = await base44.functions
      .invoke('updateTicketStatus', { ticket_id: t.id, patch })
      .catch((e) => ({ data: { error: e?.response?.data?.error || e.message } }));
    if (res?.data?.error) {
      setLaunching(null);
      setTickets((prev) => prev.map((x) => (x.id === t.id ? t : x)));
      toast({ title: 'Clôture impossible', description: res.data.error, variant: 'destructive' });
      return;
    }
    setTickets((prev) => prev.map((x) => (x.id === t.id ? res.data.ticket : x)));
    setStatsKey((k) => k + 1);
    toast({ title: `Ticket #${t.ticket_number || ''} terminé`, description: `${formatMinutes(minutes)} enregistrées.` });
  };

  const handleLaunched = (id) => {
    setTickets((prev) => prev.map((x) => (x.id === id ? { ...x, status: 'validated' } : x)));
    setLaunching(null);
  };

  const handleMoveTicket = async (ticketId, newStatus) => {
    const previous = tickets.find((t) => t.id === ticketId);
    // Optimistic update
    setTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: newStatus } : t))
    );
    const res = await base44.functions.invoke('updateTicketStatus', {
      ticket_id: ticketId,
      patch: { status: newStatus },
      actor_name: user?.full_name || user?.email,
      actor_email: user?.email,
      actor_type: 'agency',
    });
    if (res?.data?.error) {
      // Rollback + toast
      if (previous) {
        setTickets((prev) =>
          prev.map((t) => (t.id === ticketId ? previous : t))
        );
      }
      toast({
        title: 'Action impossible',
        description: res.data.error,
        variant: 'destructive',
      });
    } else {
      setStatsKey((k) => k + 1);
    }
  };

  const activeSite = activeTicket
    ? sites.find((s) => s.id === activeTicket.site_id) || null
    : null;

  if (isLoadingAuth || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <MaintenanceShell>
      <div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="flex items-end justify-between gap-4 flex-wrap mb-8">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-1">
                Maintenance Pump up
              </div>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
                Tickets
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {view === 'kanban'
                  ? `${filtered.length} ticket${filtered.length > 1 ? 's' : ''} · vue Kanban`
                  : `${tickets.length} ticket${tickets.length > 1 ? 's' : ''} · historique complet`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {view === 'kanban' && (
                <>
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Rechercher…"
                      className="pl-9 h-10 w-64 rounded-xl border-0 bg-card"
                    />
                  </div>
                  <Select value={siteFilter} onValueChange={setSiteFilter}>
                    <SelectTrigger className="h-10 w-48">
                      <ListFilter className="w-3.5 h-3.5 mr-1" />
                      <SelectValue placeholder="Tous les sites" />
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
                  <button
                    onClick={() => setMineOnly((v) => !v)}
                    aria-pressed={mineOnly}
                    className={`h-10 px-4 rounded-full text-xs font-medium border transition ${
                      mineOnly ? 'bg-foreground text-background border-foreground' : 'bg-card border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Mes tickets
                  </button>
                </>
              )}
              <div className="flex items-center rounded-full border border-border bg-card p-1">
                <button
                  onClick={() => setView('kanban')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                    view === 'kanban'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Kanban
                </button>
                <button
                  onClick={() => setView('history')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                    view === 'history'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <History className="w-3.5 h-3.5" /> Historique
                </button>
              </div>
              <Button onClick={() => setCreateOpen(true)} className="gap-2 rounded-full">
                <Plus className="w-4 h-4" /> Nouveau ticket
              </Button>
            </div>
          </div>

          {view === 'history' ? (
            <TicketsHistory tickets={tickets} sites={sites} onOpenTicket={setActiveTicket} />
          ) : tickets.length === 0 ? (
            <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
              <LayoutGrid className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2 text-foreground">Aucun ticket</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                {sites.length === 0
                  ? "Commencez par ajouter un site dans l'annuaire, puis créez votre premier ticket."
                  : 'Créez votre premier ticket pour commencer.'}
              </p>
            </div>
          ) : (
            <>
              <DeveloperStats tickets={tickets} refreshKey={statsKey} me={user} />
              <TicketKanban
                tickets={filtered}
                sites={sites}
                onOpenTicket={setActiveTicket}
                onMoveTicket={handleMoveTicket}
                onCompleteTicket={setCompleting}
                launching={launching}
                onLaunched={handleLaunched}
              />
            </>
          )}
        </motion.div>
      </div>

      <TicketDetailDrawer
        ticket={activeTicket}
        site={activeSite}
        identity={user ? { name: user.full_name, email: user.email } : null}
        isAgency={true}
        onClose={() => setActiveTicket(null)}
        onUpdated={(t) => setTickets((prev) => prev.map((x) => (x.id === t.id ? t : x)))}
        onDeleted={(id) => setTickets((prev) => prev.filter((t) => t.id !== id))}
      />

      <CompleteTicketDialog ticket={completing} onCancel={() => setCompleting(null)} onConfirm={confirmComplete} />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouveau ticket</DialogTitle>
          </DialogHeader>
          {sites.length === 0 ? (
            <div className="text-sm text-muted-foreground">
              Ajoutez d'abord au moins un site.
            </div>
          ) : (
            <CreateTicketWithSiteSelect
              sites={sites}
              user={user}
              onSubmitted={() => {
                setCreateOpen(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </MaintenanceShell>
  );
}

function CreateTicketWithSiteSelect({ sites, user, onSubmitted }) {
  const [siteId, setSiteId] = useState(sites[0]?.id || '');
  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Site concerné *</label>
        <Select value={siteId} onValueChange={setSiteId}>
          <SelectTrigger className="h-10 mt-1">
            <SelectValue />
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
      <TicketSubmitForm
        siteId={siteId}
        defaultEmail={user?.email || ''}
        defaultName={user?.full_name || ''}
        showRgpd={false}
        onSubmitted={onSubmitted}
      />
    </div>
  );
}