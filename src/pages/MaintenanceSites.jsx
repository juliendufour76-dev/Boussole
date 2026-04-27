import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Globe2, ExternalLink, Wrench, Users } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import MaintenanceShell from '@/components/maintenance/MaintenanceShell';
import { generateAccessToken } from '@/lib/maintenance';

const EMPTY = {
  name: '',
  client_name: '',
  client_email: '',
  client_contact_name: '',
  url: '',
  cms: '',
  builder: '',
  theme: '',
  host: '',
  contract_description: '',
  agency_owner_email: '',
  agency_owner_name: '',
  agency_owner_slack_id: '',
  critical_plugins: '',
  notes: '',
};

export default function MaintenanceSites() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  const [sites, setSites] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) navigate('/connexion', { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([
      base44.entities.Site.list('-updated_date', 200),
      base44.entities.Ticket.list('-created_date', 500),
    ]).then(([s, t]) => {
      setSites(s);
      setTickets(t);
      setLoading(false);
    });
  }, [isAuthenticated]);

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

  const remove = async () => {
    if (!confirm('Supprimer ce site et tous ses tickets associés ? (les tickets ne seront pas supprimés)')) return;
    await base44.entities.Site.delete(editing);
    setSites((prev) => prev.filter((s) => s.id !== editing));
    setEditing(null);
  };

  const ticketCount = (siteId) =>
    tickets.filter((t) => t.site_id === siteId && t.status !== 'validated').length;

  if (isLoadingAuth || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <MaintenanceShell>
      <div className="px-8 py-8">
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
                {sites.length} site{sites.length > 1 ? 's' : ''} sous contrat
              </p>
            </div>
            <Button onClick={openCreate} className="gap-2">
              <Plus className="w-4 h-4" /> Ajouter un site
            </Button>
          </div>

          {sites.length === 0 ? (
            <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
              <Globe2 className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2 text-foreground">Aucun site</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Commencez par référencer les sites de votre parc client.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sites.map((site) => (
                <button
                  key={site.id}
                  onClick={() => openEdit(site)}
                  className="text-left rounded-2xl bg-card border border-border/60 p-5 hover:border-primary/40 hover:shadow-sm transition group"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-1">
                        {site.cms || 'Site web'}
                      </div>
                      <h3 className="font-semibold text-foreground leading-tight truncate">
                        {site.name}
                      </h3>
                      {site.client_name && (
                        <p className="text-xs text-muted-foreground truncate">{site.client_name}</p>
                      )}
                    </div>
                    {ticketCount(site.id) > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary text-primary-foreground font-medium">
                        {ticketCount(site.id)} ouvert{ticketCount(site.id) > 1 ? 's' : ''}
                      </span>
                    )}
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
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? 'Nouveau site' : 'Modifier le site'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Nom du projet *">
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="URL principale">
                <Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://…" />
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

            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider pt-2">
              Contrat & responsable
            </div>
            <Field label="Descriptif de la prestation">
              <Input value={form.contract_description} onChange={(e) => setForm({ ...form, contract_description: e.target.value })} placeholder="3h/mois — Tacite reconduction" />
            </Field>
            <Field label="Date de la dernière intervention">
              <Input type="date" value={form.last_intervention_date || ''} onChange={(e) => setForm({ ...form, last_intervention_date: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Dev référent (nom)"><Input value={form.agency_owner_name} onChange={(e) => setForm({ ...form, agency_owner_name: e.target.value })} /></Field>
              <Field label="Dev référent (e-mail)"><Input type="email" value={form.agency_owner_email} onChange={(e) => setForm({ ...form, agency_owner_email: e.target.value })} /></Field>
              <Field label="ID Slack du dev (pour @)"><Input value={form.agency_owner_slack_id} onChange={(e) => setForm({ ...form, agency_owner_slack_id: e.target.value })} placeholder="U01ABC…" /></Field>
            </div>

            <Field label="Notes libres">
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="min-h-[60px]" />
            </Field>

            {editing !== 'new' && form.access_token && (
              <div className="rounded-md bg-muted p-3 text-[11px] font-mono text-muted-foreground break-all">
                Lien client : {window.location.origin}/maintenance/client?token={form.access_token}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            {editing !== 'new' && (
              <Button variant="ghost" className="text-destructive hover:text-destructive mr-auto" onClick={remove}>
                Supprimer
              </Button>
            )}
            <Button variant="outline" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button onClick={save}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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