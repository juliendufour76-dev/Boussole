import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Puzzle, Loader2, Search } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';
import MaintenanceShell from '@/components/maintenance/MaintenanceShell';

// Catalogue des plugins suivis sur le parc de sites maintenance.
export const PLUGINS = [
  { key: 'elementor_pro', label: 'Elementor Pro' },
  { key: 'clean_talk', label: 'Clean Talk' },
  { key: 'acf_pro', label: 'ACF Pro' },
  { key: 'wp_all_import_pro', label: 'WP All Import Pro' },
  { key: 'wp_all_export_pro', label: 'WP All Export Pro' },
  { key: 'crocoblocks_suite', label: 'Crocoblocks Suite' },
  { key: 'mailgun', label: 'Mailgun' },
  { key: 'wp_umbrella', label: 'WP Umbrella' },
];

// Normalise le tableau plugins d'un site : une entrée par plugin connu (présence only).
const normalizePresence = (site) => {
  const arr = Array.isArray(site?.plugins) ? site.plugins : [];
  return PLUGINS.map((p) => ({
    key: p.key,
    present: !!arr.find((x) => x?.key === p.key)?.present,
  }));
};

// Map des dates de renouvellement par plugin (issues des réglages globaux).
const renewalMap = (settings) => {
  const arr = Array.isArray(settings?.plugin_renewals) ? settings.plugin_renewals : [];
  const map = {};
  arr.forEach((r) => { if (r?.key) map[r.key] = r.renewal_date || ''; });
  return map;
};

export default function MaintenancePlugins() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sites, setSites] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [savingSiteId, setSavingSiteId] = useState(null);
  const [savingPlugin, setSavingPlugin] = useState(null);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) navigate('/connexion', { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([
      base44.entities.Site.list('name', 500),
      base44.entities.MaintenanceSettings.list(),
    ]).then(([s, list]) => {
      setSites(s);
      setSettings(list[0] || {});
      setLoading(false);
    });
  }, [isAuthenticated]);

  // --- Présence plugin par site (coche / décoche) ---
  const toggle = async (site, key) => {
    const plugins = normalizePresence(site).map((p) =>
      p.key === key ? { ...p, present: !p.present } : p
    );
    setSites((prev) => prev.map((s) => (s.id === site.id ? { ...s, plugins } : s)));
    setSavingSiteId(site.id);
    try {
      const updated = await base44.entities.Site.update(site.id, { plugins });
      setSites((prev) => prev.map((s) => (s.id === site.id ? updated : s)));
    } catch (e) {
      toast({ title: 'Erreur', description: e?.message || 'Enregistrement impossible', variant: 'destructive' });
    } finally {
      setSavingSiteId(null);
    }
  };

  // --- Date de renouvellement par plugin (globale, en-tête de colonne) ---
  const setRenewal = (key, date) => {
    const map = renewalMap(settings);
    map[key] = date;
    const plugin_renewals = PLUGINS.map((p) => ({ key: p.key, renewal_date: map[p.key] || '' }));
    setSettings((prev) => ({ ...prev, plugin_renewals }));
  };

  const commitRenewal = async (key) => {
    setSavingPlugin(key);
    try {
      const plugin_renewals = (settings.plugin_renewals || []).filter((r) =>
        PLUGINS.some((p) => p.key === r.key)
      );
      // ensure all keys present
      const map = renewalMap(settings);
      const normalized = PLUGINS.map((p) => ({ key: p.key, renewal_date: map[p.key] || '' }));
      let saved;
      if (settings.id) {
        saved = await base44.entities.MaintenanceSettings.update(settings.id, { plugin_renewals: normalized });
      } else {
        saved = await base44.entities.MaintenanceSettings.create({
          plugin_renewals: normalized,
          public_form_enabled: true,
          next_ticket_number: 1,
        });
      }
      setSettings(saved);
      toast({ title: 'Date de renouvellement enregistrée' });
    } catch (e) {
      toast({ title: 'Erreur', description: e?.message || 'Enregistrement impossible', variant: 'destructive' });
    } finally {
      setSavingPlugin(null);
    }
  };

  const filtered = sites.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.client_name || '').toLowerCase().includes(q)
    );
  });

  const renewals = renewalMap(settings);

  if (isLoadingAuth || loading) {
    return (
      <MaintenanceShell>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      </MaintenanceShell>
    );
  }

  return (
    <MaintenanceShell>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-1">
              Maintenance
            </div>
            <h1 className="text-2xl font-semibold flex items-center gap-2">
              <Puzzle className="w-5 h-5 text-primary" /> Plugins
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Cochez les plugins présents sur chaque site. La date de renouvellement (licence agence) se règle dans l'en-tête de chaque colonne.
            </p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par client ou site…"
              className="pl-9 w-72"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card overflow-x-auto">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead>
              <tr className="bg-muted/40">
                <th className="text-left font-medium px-4 py-3 sticky left-0 bg-muted/40 z-10 min-w-[200px] border-b border-border/60">
                  Site
                </th>
                {PLUGINS.map((p) => (
                  <th
                    key={p.key}
                    className="px-2 py-2 text-center min-w-[140px] border-b border-border/60"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="text-[11px] font-medium leading-tight text-foreground">
                        {p.label}
                      </span>
                      {savingPlugin === p.key && (
                        <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex justify-center mt-1.5">
                      <Input
                        type="date"
                        value={renewals[p.key] || ''}
                        onChange={(e) => setRenewal(p.key, e.target.value)}
                        onBlur={() => commitRenewal(p.key)}
                        className="h-7 text-[10px] w-[124px] px-1.5"
                        title={`Renouvellement ${p.label}`}
                      />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((site) => {
                const plugins = normalizePresence(site);
                return (
                  <tr key={site.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 sticky left-0 bg-card z-10 border-b border-border/40">
                      <div className="flex items-center gap-2">
                        <div className="min-w-0">
                          <div className="font-medium text-foreground leading-tight truncate">
                            {site.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                            {site.client_name}
                          </div>
                        </div>
                        {savingSiteId === site.id && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground shrink-0" />
                        )}
                      </div>
                    </td>
                    {plugins.map((p) => (
                      <td key={p.key} className="px-2 py-3 text-center border-b border-border/40">
                        <Checkbox
                          checked={p.present}
                          onCheckedChange={() => toggle(site, p.key)}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={PLUGINS.length + 1} className="px-4 py-12 text-center text-muted-foreground">
                    Aucun site.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </MaintenanceShell>
  );
}