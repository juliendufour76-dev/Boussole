import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, Wrench, Plus, ExternalLink, LogOut, Globe2, ClipboardCheck, Camera } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TICKET_STATUSES, getMaintenanceClientIdentity, setMaintenanceClientIdentity } from '@/lib/maintenance';
import StatusBadge from '@/components/maintenance/StatusBadge';
import PriorityBadge from '@/components/maintenance/PriorityBadge';
import TypeBadge from '@/components/maintenance/TypeBadge';
import TicketDetailDrawer from '@/components/maintenance/TicketDetailDrawer';
import TicketSubmitForm from '@/components/maintenance/TicketSubmitForm';
import RecettePointForm from '@/components/recettage/RecettePointForm';
import RecettePointDetail from '@/components/recettage/RecettePointDetail';
import { RecetteTypeBadge, RecetteStatusBadge } from '@/components/recettage/RecetteBadges';

export default function MaintenanceClientPortal() {
  const navigate = useNavigate();
  const [site, setSite] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTicket, setActiveTicket] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [recettes, setRecettes] = useState([]);
  const [recetteOpen, setRecetteOpen] = useState(false);
  const [activeRecette, setActiveRecette] = useState(null);
  const [siteToken, setSiteToken] = useState(null);
  const identity = getMaintenanceClientIdentity();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (!token) return navigate('/maintenance/acces');

    const load = async () => {
      const sites = await base44.entities.Site.filter({ access_token: token });
      if (!sites.length) return navigate('/maintenance/acces');
      const s = sites[0];
      setSite(s);
      setSiteToken(token);
      const t = await base44.entities.Ticket.filter({ site_id: s.id }, '-created_date', 200);
      setTickets(t);
      const r = await base44.entities.RecettePoint.filter({ site_id: s.id }, '-created_date', 200);
      setRecettes(r);
      setLoading(false);

      const ticketParam = params.get('ticket');
      if (ticketParam) {
        const found = t.find((x) => x.id === ticketParam);
        if (found) setActiveTicket(found);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!site?.id) return;
    const unsub = base44.entities.Ticket.subscribe((event) => {
      if (event.data?.site_id !== site.id) return;
      if (event.type === 'create') setTickets((prev) => [event.data, ...prev]);
      else if (event.type === 'update')
        setTickets((prev) => prev.map((t) => (t.id === event.id ? event.data : t)));
      else if (event.type === 'delete')
        setTickets((prev) => prev.filter((t) => t.id !== event.id));
    });
    return unsub;
  }, [site?.id]);

  const refreshRecettes = async () => {
    if (!site?.id) return;
    const r = await base44.entities.RecettePoint.filter({ site_id: site.id }, '-created_date', 200);
    setRecettes(r);
  };

  // Temps réel sur les points de recettage du site.
  useEffect(() => {
    if (!site?.id) return;
    const unsub = base44.entities.RecettePoint.subscribe((event) => {
      if (event.data?.site_id !== site.id) return;
      if (event.type === 'create') setRecettes((prev) => [event.data, ...prev]);
      else if (event.type === 'update')
        setRecettes((prev) => prev.map((r) => (r.id === event.id ? event.data : r)));
      else if (event.type === 'delete')
        setRecettes((prev) => prev.filter((r) => (r.id !== event.id)));
    });
    return unsub;
  }, [site?.id]);

  const grouped = useMemo(() => {
    return TICKET_STATUSES.map((s) => ({
      ...s,
      tickets: tickets.filter((t) => t.status === s.value),
    }));
  }, [tickets]);

  const handleLogout = () => {
    setMaintenanceClientIdentity(null);
    localStorage.removeItem('boussole_maintenance_identity');
    navigate('/maintenance/acces');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#efe8e0' }}>
        <div className="w-8 h-8 border-2 rounded-full animate-spin" style={{ borderColor: 'rgba(10,33,38,0.15)', borderTopColor: '#f85126' }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#efe8e0' }}>
      <header className="sticky top-0 z-30 backdrop-blur border-b border-border/30" style={{ background: 'rgba(239, 232, 224, 0.85)' }}>
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#0a2126' }}>
              <Compass className="w-4 h-4" style={{ color: '#f85126' }} />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight" style={{ color: '#0a2126' }}>UpSite</div>
              <div className="text-[11px] flex items-center gap-1" style={{ color: '#0a2126', opacity: 0.6 }}>
                <Wrench className="w-3 h-3" /> Maintenance
              </div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5 text-xs">
            <LogOut className="w-3.5 h-3.5" /> Quitter
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="bg-white rounded-2xl p-6 mb-8 border border-border/40 shadow-sm">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] mb-1" style={{ color: '#0a2126', opacity: 0.6 }}>
                  <Globe2 className="w-3 h-3" /> Site sous maintenance
                </div>
                <h1 className="text-3xl font-semibold tracking-tight" style={{ color: '#0a2126' }}>
                  {site.name}
                </h1>
                {identity?.name && (
                  <p className="text-sm mt-1" style={{ color: '#0a2126', opacity: 0.7 }}>
                    Bonjour {identity.name},
                  </p>
                )}
                {site.url && (
                  <a
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs mt-2 hover:underline"
                    style={{ color: '#f85126' }}
                  >
                    <ExternalLink className="w-3 h-3" /> {site.url}
                  </a>
                )}
                {site.contract_description && (
                  <p className="text-xs mt-2" style={{ color: '#0a2126', opacity: 0.6 }}>
                    {site.contract_description}
                  </p>
                )}
              </div>
              <Button
                onClick={() => setCreateOpen(true)}
                className="gap-2 rounded-xl border-0 shrink-0"
                style={{ background: '#f85126', color: '#fff' }}
              >
                <Plus className="w-4 h-4" /> Nouvelle demande
              </Button>
            </div>
          </div>

          <h2 className="text-2xl font-semibold mb-4" style={{ color: '#0a2126' }}>
            Vos tickets
          </h2>

          {tickets.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-border/40">
              <Wrench className="w-8 h-8 mx-auto mb-3" style={{ color: '#0a2126', opacity: 0.4 }} />
              <h3 className="text-lg font-semibold mb-1" style={{ color: '#0a2126' }}>
                Aucun ticket pour le moment
              </h3>
              <p className="text-sm mb-4" style={{ color: '#0a2126', opacity: 0.6 }}>
                Soumettez votre première demande ci-dessous.
              </p>
              <Button onClick={() => setCreateOpen(true)} className="gap-2 rounded-xl border-0" style={{ background: '#f85126', color: '#fff' }}>
                <Plus className="w-4 h-4" /> Nouvelle demande
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {grouped.map((g) =>
                g.tickets.length === 0 ? null : (
                  <div key={g.value}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: g.color }} />
                      <span className="text-xs font-medium uppercase tracking-wider" style={{ color: '#0a2126', opacity: 0.7 }}>
                        {g.label}
                      </span>
                      <span className="text-[11px]" style={{ color: '#0a2126', opacity: 0.4 }}>
                        {g.tickets.length}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {g.tickets.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setActiveTicket(t)}
                          className="w-full text-left bg-white rounded-xl p-4 border border-border/40 hover:border-primary/40 transition group"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                                <span className="text-[10px] font-mono" style={{ color: '#0a2126', opacity: 0.5 }}>
                                  #{t.ticket_number || '—'}
                                </span>
                                <StatusBadge status={t.status} />
                                <TypeBadge type={t.type} />
                                <PriorityBadge priority={t.priority} />
                              </div>
                              <div className="font-medium text-sm leading-snug" style={{ color: '#0a2126' }}>
                                {t.title}
                              </div>
                            </div>
                            <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition" style={{ color: '#f85126' }} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* Recettage */}
          <div className="mt-12">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-2xl font-semibold flex items-center gap-2" style={{ color: '#0a2126' }}>
                  <ClipboardCheck className="w-5 h-5" /> Recettage
                </h2>
                <p className="text-xs mt-0.5" style={{ color: '#0a2126', opacity: 0.6 }}>
                  Signalez les anomalies, remarques ou validations observées pendant la reprise de votre site.
                </p>
              </div>
              <Button
                onClick={() => setRecetteOpen(true)}
                className="gap-2 rounded-xl border-0 shrink-0"
                style={{ background: '#f85126', color: '#fff' }}
              >
                <Plus className="w-4 h-4" /> Signaler un point
              </Button>
            </div>

            {recettes.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-border/40">
                <ClipboardCheck className="w-7 h-7 mx-auto mb-2" style={{ color: '#0a2126', opacity: 0.4 }} />
                <p className="text-sm" style={{ color: '#0a2126', opacity: 0.6 }}>
                  Aucun point de recettage pour le moment.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {recettes.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => setActiveRecette(r)}
                    className="w-full text-left bg-white rounded-xl p-4 border border-border/40 hover:border-primary/40 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                      <span className="text-[10px] font-mono" style={{ color: '#0a2126', opacity: 0.5 }}>
                        #{r.point_number || '—'}
                      </span>
                      <RecetteStatusBadge status={r.status} />
                      <RecetteTypeBadge type={r.type} />
                      {r.attachments?.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground ml-auto">
                          <Camera className="w-3 h-3" /> {r.attachments.length}
                        </span>
                      )}
                    </div>
                    <div className="font-medium text-sm leading-snug" style={{ color: '#0a2126' }}>
                      {r.title}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </main>

      <TicketDetailDrawer
        ticket={activeTicket}
        site={site}
        identity={identity}
        isAgency={false}
        onClose={() => setActiveTicket(null)}
        onUpdated={(t) => setTickets((prev) => prev.map((x) => (x.id === t.id ? t : x)))}
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouvelle demande de maintenance</DialogTitle>
          </DialogHeader>
          <TicketSubmitForm
            siteId={site.id}
            defaultEmail={identity?.email || site.client_email || ''}
            defaultName={identity?.name || site.client_contact_name || ''}
            showRgpd={false}
            onSubmitted={() => setCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={recetteOpen} onOpenChange={setRecetteOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Signaler un point de recettage</DialogTitle>
          </DialogHeader>
          <RecettePointForm
            siteId={site.id}
            accessToken={siteToken}
            defaultEmail={identity?.email || site.client_email || ''}
            defaultName={identity?.name || site.client_contact_name || ''}
            onSubmitted={() => {
              setRecetteOpen(false);
              refreshRecettes();
            }}
          />
        </DialogContent>
      </Dialog>

      <RecettePointDetail
        point={activeRecette}
        site={site}
        isAgency={false}
        onClose={() => setActiveRecette(null)}
        onUpdated={(r) => {
          setRecettes((prev) => prev.map((x) => (x.id === r.id ? r : x)));
          setActiveRecette(r);
        }}
      />
    </div>
  );
}