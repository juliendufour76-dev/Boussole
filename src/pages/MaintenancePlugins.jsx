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

// Normalise le tableau plugins d'un site : une entrée par plugin connu.
const normalize = (site) => {
  const arr = Array.isArray(site?.plugins) ? site.plugins : [];
  return PLUGINS.map((p) => {
    const found = arr.find((x) => x?.key === p.key);
    return {
      key: p.key,
      present: !!found?.present,
      renewal_date: found?.renewal_date || '',
    };
  });
};

export default function MaintenancePlugins() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) navigate('/connexion', { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    base44.entities.Site.list('name', 500).then((s) => {
      setSites(s);
      setLoading(false);
    });
  }, [isAuthenticated]);

  const persist = async (site, plugins) => {
    setSavingId(site.id);
    try {
      const updated = await base44.entities.Site.update(site.id, { plugins });
      setSites((prev) => prev.map((s) => (s.id === site.id ? updated : s)));
    } catch (e) {
      toast({ title: 'Erreur', description: e?.message || 'Enregistrement impossible', variant: 'destructive' });
    } finally {
      setSavingId(null);
    }
  };

  const toggle = (site, key) => {
    const plugins = normalize(site).map((p) =>
      p.key === key ? { ...p, present: !p.present } : p
    );
    setSites((prev) => prev.map((s) => (s.id === site.id ? { ...s, plugins } : s)));
    persist(site, plugins);
  };

  const setRenewal = (site, key, date) => {
    const plugins = normalize(site).map((p) =>
      p.key === key ? { ...p, renewal_date: date } : p
    );
    setSites((prev) => prev.map((s) => (s.id === site.id ? { ...s, plugins } : s)));
  };

  // Persistance au blur (évite un update par frappe clavier sur le champ date).
  const commitRenewal = (site) => {
    const current = sites.find((s) => s.id === site.id);
    if (current) persist(site, normalize(current));
  };

  const filtered = sites.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.client_name || '').toLowerCase().includes(q) ||
      (s.url || '').toLowerCase().includes(q)
    );
  });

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
              Cochez les plugins présents sur chaque site et renseignez la date de renouvellement.
            </p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un site…"
              className="pl-9 w-64"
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
                    className="px-2 py-3 text-center min-w-[128px] border-b border-border/60"
                  >
                    <div className="text-[11px] font-medium leading-tight text-foreground">
                      {p.label}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((site) => {
                const plugins = normalize(site);
                return (
                  <tr key={site.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 sticky left-0 bg-card z-10 border-b border-border/40">
                      <div className="flex items-center gap-2">
                        <div className="min-w-0">
                          <div className="font-medium text-foreground leading-tight truncate">
                            {site.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                            {site.client_name || site.url}
                          </div>
                        </div>
                        {savingId === site.id && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground shrink-0" />
                        )}
                      </div>
                    </td>
                    {plugins.map((p) => (
                      <td key={p.key} className="px-2 py-3 text-center align-top border-b border-border/40">
                        <div className="flex flex-col items-center gap-1.5">
                          <Checkbox
                            checked={p.present}
                            onCheckedChange={() => toggle(site, p.key)}
                          />
                          {p.present && (
                            <Input
                              type="date"
                              value={p.renewal_date || ''}
                              onChange={(e) => setRenewal(site, p.key, e.target.value)}
                              onBlur={() => commitRenewal(site)}
                              className="h-7 text-[10px] w-[118px] px-1.5"
                            />
                          )}
                        </div>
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