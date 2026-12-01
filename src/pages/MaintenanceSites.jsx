import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Globe2, ExternalLink, Wrench, Users, History, Image as ImageIcon, Loader2, ShieldCheck, AlertTriangle, Search, ArrowDownAZ, ArrowUpAZ, Clock, RefreshCw, MousePointerClick, Eye, Percent, TrendingUp, X, ClipboardCheck } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import MaintenanceShell from '@/components/maintenance/MaintenanceShell';
import SitesDashboard from '@/components/maintenance/SitesDashboard';
import SiteTicketsHistoryDialog from '@/components/maintenance/SiteTicketsHistoryDialog';
import TicketDetailDrawer from '@/components/maintenance/TicketDetailDrawer';
import { generateAccessToken } from '@/lib/maintenance';
import { presentPlugins } from '@/lib/maintenancePlugins';
import ParcMapView from '@/components/parc/ParcMapView';
import ParcSummary from '@/components/parc/ParcSummary';
import ViewToggle from '@/components/parc/ViewToggle';
import ConnectPluginDialog from '@/components/parc/ConnectPluginDialog';
import { countStates, getMonitorState, STATE_META } from '@/lib/monitoring';

const EMPTY = {
  name: '',
  client_name: '',
  client_email: '',
  client_contact_name: '',
  url: '',
  logo_url: '',
  cms: '',
  builder: '',
  theme: '',
  host: '',
  contract_description: '',
  under_contract: false,
  monthly_amount: '',
  agency_owner_email: '',
  agency_owner_name: '',
  agency_owner_slack_id: '',
  critical_plugins: '',
  notes: '',
  contract_end_date: '',
  assigned_recetteurs: [],
};

export default function MaintenanceSites() {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sites, setSites] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [fetchingLogo, setFetchingLogo] = useState(false);
  const [historySite, setHistorySite] = useState(null);
  const [activeArchivedTicket, setActiveArchivedTicket] = useState(null);
  const [search, setSearch] = useState('');
  const [contractFilter, setContractFilter] = useState('all'); // all | under | none
  const [sortBy, setSortBy] = useState('name_asc'); // name_asc | name_desc | recent
  const [syncingGsc, setSyncingGsc] = useState(false);
  const [newRecetteur, setNewRecetteur] = useState('');
  const [view, setView] = useState('map'); // map | list
  const [monitors, setMonitors] = useState([]);
  const [connectSite, setConnectSite] = useState(null);
  const monitorsBySite = React.useMemo(
    () => Object.fromEntries(monitors.map((m) => [m.site_id, m])),
    [monitors]
  );

  const addRecetteur = () => {
    const email = newRecetteur.trim().toLowerCase();
    if (email && !(form.assigned_recetteurs || []).includes(email)) {
      setForm((f) => ({ ...f, assigned_recetteurs: [...(f.assigned_recetteurs || []), email] }));
    }
    setNewRecetteur('');
  };
  const removeRecetteur = (email) => {
    setForm((f) => ({
      ...f,
      assigned_recetteurs: (f.assigned_recetteurs || []).filter((e) => e !== email),
    }));
  };

  const syncGsc = async () => {
    setSyncingGsc(true);
    const res = await base44.functions.invoke('syncGoogleSearchConsole', {});
    setSyncingGsc(false);
    const data = res?.data;
    if (!data?.success) {
      toast({
        title: 'Synchronisation GSC échouée',
        description: data?.error || 'Erreur inconnue',
        variant: 'destructive',
      });
      return;
    }
    // Recharger les sites pour afficher les nouveaux KPI
    const fresh = await base44.entities.Site.list('-updated_date', 200);
    setSites(fresh);
    toast({
      title: 'Synchronisation GSC terminée',
      description: `${data.summary.ok} site(s) synchronisé(s) · ${data.summary.no_access} sans accès · ${data.summary.error} erreur(s)`,
    });
  };

  const fetchLogo = async () => {
    if (!form.url) return;
    setFetchingLogo(true);
    const res = await base44.functions.invoke('fetchSiteLogo', { url: form.url });
    setFetchingLogo(false);
    if (res?.data?.logo_url) {
      setForm((f) => ({ ...f, logo_url: res.data.logo_url }));
    }
  };

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) navigate('/connexion', { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([
      base44.entities.Site.list('-updated_date', 200),
      base44.entities.Ticket.list('-created_date', 500),
      base44.entities.SiteMonitor.list('-updated_date', 500),
    ]).then(([s, t, m]) => {
      setSites(s);
      setTickets(t);
      setMonitors(m);
      setLoading(false);
    });
    // Remontées du plugin et contrôles de disponibilité en temps réel
    return base44.entities.SiteMonitor.subscribe((event) => {
      if (event.type === 'delete') setMonitors((prev) => prev.filter((x) => x.id !== event.id));
      else upsertMonitor(event.data);
    });
  }, [isAuthenticated]);

  const upsertMonitor = (m) =>
    setMonitors((prev) => (prev.some((x) => x.id === m.id) ? prev.map((x) => (x.id === m.id ? m : x)) : [...prev, m]));

  const openCreate = () => {
    setEditing('new');
    setForm({ ...EMPTY });
  };
  const openEdit = (site) => {
    setEditing(site.id);
    setForm({ ...EMPTY, ...site });
  };

  const save = async () => {
    if (!form.name) return;
    const payload = { ...form };
    // Convertir monthly_amount en number ou null
    payload.monthly_amount =
      payload.monthly_amount === '' || payload.monthly_amount == null
        ? null
        : Number(payload.monthly_amount);
    if (editing === 'new') {
      payload.access_token = generateAccessToken();
      const created = await base44.entities.Site.create(payload);
      setSites((prev) => [created, ...prev]);
    } else {
      const updated = await base44.entities.Site.update(editing, payload);
      setSites((prev) => prev.map((s) => (s.id === editing ? updated : s)));
    }
    setEditing(null);
  };

  const editingSite = editing && editing !== 'new' ? sites.find((s) => s.id === editing) : null;

  const remove = async () => {
    if (!confirm('Supprimer ce site et tous ses tickets associés ? (les tickets ne seront pas supprimés)')) return;
    await base44.entities.Site.delete(editing);
    setSites((prev) => prev.filter((s) => s.id !== editing));
    setEditing(null);
  };

  const ticketCount = (siteId) =>
    tickets.filter((t) => t.site_id === siteId && t.status !== 'validated').length;

  const filteredSites = React.useMemo(() => {
    let list = [...sites];
    if (contractFilter === 'under') list = list.filter((s) => s.under_contract);
    else if (contractFilter === 'none') list = list.filter((s) => !s.under_contract);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) =>
          (s.name || '').toLowerCase().includes(q) ||
          (s.client_name || '').toLowerCase().includes(q) ||
          (s.url || '').toLowerCase().includes(q)
      );
    }
    if (sortBy === 'name_asc') list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    else if (sortBy === 'name_desc') list.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    else if (sortBy === 'recent')
      list.sort((a, b) => new Date(b.updated_date || 0) - new Date(a.updated_date || 0));
    return list;
  }, [sites, search, contractFilter, sortBy]);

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
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-end justify-between gap-4 flex-wrap mb-8">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-1">
                Maintenance Pump up
              </div>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
                Annuaire des sites
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {sites.length} site{sites.length > 1 ? 's' : ''} référencé{sites.length > 1 ? 's' : ''} ·{' '}
                {sites.filter((s) => s.under_contract).length} sous contrat
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={syncGsc}
                variant="outline"
                disabled={syncingGsc}
                className="gap-2 rounded-full"
              >
                {syncingGsc ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {syncingGsc ? 'Synchronisation…' : 'Synchroniser les GSC'}
              </Button>
              <Button onClick={openCreate} className="gap-2 rounded-full">
                <Plus className="w-4 h-4" /> Ajouter un site
              </Button>
            </div>
          </div>

          {/* Dashboard KPI */}
          <SitesDashboard sites={sites} />
          <ParcSummary counts={countStates(sites, monitorsBySite)} total={sites.length} />

          {/* Filtres */}
          {sites.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap mb-5">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un site, un client…"
                  className="pl-9 h-10 rounded-xl border-0 bg-card"
                />
              </div>
              <Select value={contractFilter} onValueChange={setContractFilter}>
                <SelectTrigger className="h-10 w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les contrats</SelectItem>
                  <SelectItem value="under">Sous contrat</SelectItem>
                  <SelectItem value="none">Sans contrat</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-10 w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name_asc">
                    <span className="flex items-center gap-2">
                      <ArrowDownAZ className="w-3.5 h-3.5" /> Nom (A → Z)
                    </span>
                  </SelectItem>
                  <SelectItem value="name_desc">
                    <span className="flex items-center gap-2">
                      <ArrowUpAZ className="w-3.5 h-3.5" /> Nom (Z → A)
                    </span>
                  </SelectItem>
                  <SelectItem value="recent">
                    <span className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" /> Récemment modifiés
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
              <ViewToggle value={view} onChange={setView} />
            </div>
          )}

          {sites.length === 0 ? (
            <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
              <Globe2 className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2 text-foreground">Aucun site</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Commencez par référencer les sites de votre parc client.
              </p>
            </div>
          ) : view === 'map' ? (
            <ParcMapView
              sites={filteredSites}
              monitorsBySite={monitorsBySite}
              openTicketsFor={ticketCount}
              onEdit={openEdit}
              onConnect={setConnectSite}
              onHistory={setHistorySite}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSites.map((site) => (
                <button
                  key={site.id}
                  onClick={() => openEdit(site)}
                  className="text-left rounded-2xl bg-card/30 backdrop-blur-md border border-border/50 p-5 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 transition group relative"
                >
                  {/* Badge contrat en haut à droite */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <span
                      title={`Supervision : ${STATE_META[getMonitorState(monitorsBySite[site.id])].label}`}
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: STATE_META[getMonitorState(monitorsBySite[site.id])].hex }}
                    />
                    {ticketCount(site.id) > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary text-primary-foreground font-medium">
                        {ticketCount(site.id)} ouvert{ticketCount(site.id) > 1 ? 's' : ''}
                      </span>
                    )}
                    {site.under_contract ? (
                      <span
                        title="Sous contrat de maintenance"
                        className="w-7 h-7 rounded-full flex items-center justify-center bg-green-100 text-green-700"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span
                        title="Pas de contrat de maintenance"
                        className="w-7 h-7 rounded-full flex items-center justify-center bg-amber-100 text-amber-700"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="flex items-start gap-3 mb-3 pr-16">
                    {site.logo_url ? (
                      <img
                        src={site.logo_url}
                        alt={site.name}
                        className="w-10 h-10 rounded-lg object-contain bg-muted border border-border/40 shrink-0"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                        <Globe2 className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-1">
                        {site.cms || 'Site web'}
                      </div>
                      <h3 className="font-semibold text-foreground leading-tight truncate">
                        {site.name}
                      </h3>
                    </div>
                  </div>
                  <div className="space-y-1 text-[11px] text-muted-foreground">
                    {site.url && (
                      <div className="flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" />
                        <span className="truncate">{site.url}</span>
                      </div>
                    )}
                    {site.contract_description && (
                      <div className="flex items-center gap-1">
                        <Wrench className="w-3 h-3" />
                        <span className="truncate">{site.contract_description}</span>
                      </div>
                    )}
                    {site.agency_owner_name && (
                      <div className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        <span className="truncate">Réf. {site.agency_owner_name}</span>
                      </div>
                    )}
                  </div>

                  {site.gsc_sync_status === 'ok' && (
                    <div className="mt-3 pt-3 border-t border-border/50 grid grid-cols-4 gap-2">
                      <GscStat
                        icon={MousePointerClick}
                        label="Clics 28j"
                        value={formatNumber(site.gsc_clicks_28d)}
                      />
                      <GscStat
                        icon={Eye}
                        label="Impr. 28j"
                        value={formatNumber(site.gsc_impressions_28d)}
                      />
                      <GscStat
                        icon={Percent}
                        label="CTR moyen"
                        value={site.gsc_ctr_28d != null ? `${site.gsc_ctr_28d}%` : '—'}
                      />
                      <GscStat
                        icon={TrendingUp}
                        label="Pos. moy."
                        value={site.gsc_position_28d != null ? site.gsc_position_28d : '—'}
                      />
                    </div>
                  )}
                  {site.gsc_sync_status === 'no_access' && (
                    <div className="mt-3 pt-3 border-t border-border/50 text-[10px] text-muted-foreground flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Pas d'accès GSC pour ce site
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {connectSite && (
        <ConnectPluginDialog
          site={connectSite}
          monitor={monitorsBySite[connectSite.id]}
          onClose={() => setConnectSite(null)}
          onConnected={upsertMonitor}
        />
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
          {/* Header sticky : titre + actions principales */}
          <div className="sticky top-0 z-10 bg-card border-b border-border/60 px-6 py-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              {editingSite?.logo_url ? (
                <img
                  src={editingSite.logo_url}
                  alt=""
                  className="w-8 h-8 rounded-md object-contain bg-muted border border-border/40 shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : null}
              <DialogTitle className="truncate">
                {editing === 'new' ? 'Nouveau site' : form.name || 'Modifier le site'}
              </DialogTitle>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {editingSite && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setHistorySite(editingSite)}
                  className="gap-2"
                >
                  <History className="w-3.5 h-3.5" />
                  Historique des tickets
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
                Annuler
              </Button>
              <Button size="sm" onClick={save}>
                Enregistrer
              </Button>
            </div>
          </div>

          <div className="px-6 py-5 space-y-4">
            {/* Logo + URL */}
            <div className="flex items-start gap-4">
              <div className="shrink-0">
                <label className="text-xs font-medium text-muted-foreground">Logo</label>
                <div className="mt-1 w-20 h-20 rounded-xl border border-border bg-muted flex items-center justify-center overflow-hidden">
                  {form.logo_url ? (
                    <img
                      src={form.logo_url}
                      alt="logo"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
              </div>
              <div className="flex-1 space-y-3">
                <Field label="URL principale">
                  <div className="flex gap-2">
                    <Input
                      value={form.url}
                      onChange={(e) => setForm({ ...form, url: e.target.value })}
                      placeholder="https://…"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={fetchLogo}
                      disabled={!form.url || fetchingLogo}
                      className="gap-2 shrink-0"
                    >
                      {fetchingLogo ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5" />
                      )}
                      Récupérer le logo
                    </Button>
                  </div>
                </Field>
                {form.logo_url && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logo_url: '' })}
                    className="text-[11px] text-muted-foreground hover:text-destructive"
                  >
                    Retirer le logo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Nom du projet *">
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Nom client (entreprise)">
                <Input value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
              </Field>
              <Field label="Contact client (nom)">
                <Input value={form.client_contact_name} onChange={(e) => setForm({ ...form, client_contact_name: e.target.value })} />
              </Field>
              <Field label="E-mail client (accès portail) *">
                <Input type="email" value={form.client_email} onChange={(e) => setForm({ ...form, client_email: e.target.value })} />
              </Field>
              <Field label="Date de mise en ligne">
                <Input type="date" value={form.launch_date || ''} onChange={(e) => setForm({ ...form, launch_date: e.target.value })} />
              </Field>
            </div>

            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider pt-2">
              Environnement technique
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="CMS"><Input value={form.cms} onChange={(e) => setForm({ ...form, cms: e.target.value })} placeholder="WordPress, Shopify…" /></Field>
              <Field label="Builder / framework"><Input value={form.builder} onChange={(e) => setForm({ ...form, builder: e.target.value })} placeholder="Elementor, Divi…" /></Field>
              <Field label="Thème / template"><Input value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} /></Field>
              <Field label="Hébergeur"><Input value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} /></Field>
            </div>
            <Field label="Plugins critiques / notes techniques">
              <Textarea value={form.critical_plugins} onChange={(e) => setForm({ ...form, critical_plugins: e.target.value })} className="min-h-[60px]" />
            </Field>

            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1.5">Plugins installés</div>
              {(() => {
                const list = presentPlugins({ plugins: form.plugins });
                if (list.length === 0) {
                  return (
                    <p className="text-[11px] text-muted-foreground italic">
                      Aucun plugin coché. Rendez-vous sur l'onglet <span className="font-medium">Plugins</span> pour les renseigner.
                    </p>
                  );
                }
                return (
                  <div className="flex flex-wrap gap-1.5">
                    {list.map((p) => (
                      <span
                        key={p.key}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] bg-primary/10 text-primary border border-primary/20"
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {p.label}
                      </span>
                    ))}
                  </div>
                );
              })()}
            </div>

            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider pt-2">
              Contrat & responsable
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-border/60 p-3 cursor-pointer hover:bg-muted/40 transition">
              <Checkbox
                checked={!!form.under_contract}
                onCheckedChange={(v) => setForm({ ...form, under_contract: !!v })}
                className="mt-0.5"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-foreground flex items-center gap-2">
                  {form.under_contract ? (
                    <ShieldCheck className="w-4 h-4 text-green-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  )}
                  Client sous contrat de maintenance
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {form.under_contract
                    ? 'Un badge sécurisé s\'affichera sur la fiche du site.'
                    : 'Un badge d\'alerte s\'affichera sur la fiche du site.'}
                </div>
              </div>
            </label>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <Field label="Descriptif de la prestation">
                  <Input value={form.contract_description} onChange={(e) => setForm({ ...form, contract_description: e.target.value })} placeholder="3h/mois — Tacite reconduction" />
                </Field>
              </div>
              <Field label="Montant mensuel (€ HT)">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.monthly_amount ?? ''}
                  onChange={(e) => setForm({ ...form, monthly_amount: e.target.value })}
                  placeholder="150"
                />
              </Field>
            </div>
            <Field label="Date de la dernière intervention">
              <Input type="date" value={form.last_intervention_date || ''} onChange={(e) => setForm({ ...form, last_intervention_date: e.target.value })} />
            </Field>
            <Field label="Échéance du contrat (renouvellement)">
              <Input type="date" value={form.contract_end_date || ''} onChange={(e) => setForm({ ...form, contract_end_date: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Dev référent (nom)"><Input value={form.agency_owner_name} onChange={(e) => setForm({ ...form, agency_owner_name: e.target.value })} /></Field>
              <Field label="Dev référent (e-mail)"><Input type="email" value={form.agency_owner_email} onChange={(e) => setForm({ ...form, agency_owner_email: e.target.value })} /></Field>
              <Field label="ID Slack du dev (pour @)"><Input value={form.agency_owner_slack_id} onChange={(e) => setForm({ ...form, agency_owner_slack_id: e.target.value })} placeholder="U01ABC…" /></Field>
            </div>

            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <ClipboardCheck className="w-3.5 h-3.5" /> Recetteurs assignés
                <span className="font-normal normal-case">— accès limité à l'onglet Recettage, sur ce site uniquement</span>
              </div>
              <div className="flex gap-2">
                <Input
                  type="email"
                  value={newRecetteur}
                  onChange={(e) => setNewRecetteur(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addRecetteur();
                    }
                  }}
                  placeholder="prenom.nom@pumpup.fr"
                />
                <Button type="button" variant="outline" onClick={addRecetteur} className="shrink-0">
                  Ajouter
                </Button>
              </div>
              {(form.assigned_recetteurs || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {form.assigned_recetteurs.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] bg-muted border border-border/60"
                    >
                      {email}
                      <button
                        type="button"
                        onClick={() => removeRecetteur(email)}
                        className="text-muted-foreground hover:text-destructive"
                        title="Retirer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <Field label="Notes libres">
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="min-h-[60px]" />
            </Field>

            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider pt-2">
              Google Search Console
            </div>
            <Field label="Propriété GSC (optionnel — détecté automatiquement via l'URL si vide)">
              <Input
                value={form.gsc_property || ''}
                onChange={(e) => setForm({ ...form, gsc_property: e.target.value })}
                placeholder="sc-domain:example.com  ou  https://example.com/"
                className="font-mono text-xs"
              />
            </Field>
            {form.gsc_last_sync && (
              <div className="text-[11px] text-muted-foreground">
                Dernière synchro : {new Date(form.gsc_last_sync).toLocaleString('fr-FR')} ·{' '}
                Statut : <span className="font-medium">{form.gsc_sync_status || '—'}</span>
              </div>
            )}

            {editing !== 'new' && form.access_token && (
              <div className="rounded-md bg-muted p-3 text-[11px] font-mono text-muted-foreground break-all">
                Lien client : {window.location.origin}/maintenance/client?token={form.access_token}
              </div>
            )}

            {editing !== 'new' && (
              <div className="pt-2 border-t border-border/60">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={remove}
                >
                  Supprimer ce site
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <SiteTicketsHistoryDialog
        open={!!historySite}
        onOpenChange={(o) => !o && setHistorySite(null)}
        site={historySite}
        onOpenTicket={(t) => {
          setHistorySite(null);
          setActiveArchivedTicket(t);
        }}
      />

      <TicketDetailDrawer
        ticket={activeArchivedTicket}
        site={activeArchivedTicket ? sites.find((s) => s.id === activeArchivedTicket.site_id) : null}
        identity={user ? { name: user.full_name, email: user.email } : null}
        isAgency={true}
        onClose={() => setActiveArchivedTicket(null)}
        onUpdated={(t) => {
          setTickets((prev) => prev.map((x) => (x.id === t.id ? t : x)));
          setActiveArchivedTicket(t);
        }}
      />
    </MaintenanceShell>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function GscStat({ icon: Icon, label, value }) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-muted-foreground">
        <Icon className="w-2.5 h-2.5" /> {label}
      </div>
      <div className="text-sm font-semibold text-foreground tabular-nums">{value}</div>
    </div>
  );
}

function formatNumber(n) {
  if (n == null) return '—';
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'k';
  return String(n);
}