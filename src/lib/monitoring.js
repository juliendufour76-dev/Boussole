// États de supervision d'un site (plugin WordPress UpSite Monitor + contrôle de disponibilité).
// Une donnée absente ou expirée n'est jamais considérée comme saine.

export const STALE_AFTER_MS = 3 * 60 * 60 * 1000; // 3 h sans remontée = données expirées

export const STATE_ORDER = ['critical', 'warning', 'ok', 'stale', 'pending', 'not_connected'];

export const STATE_META = {
  ok: { label: 'Opérationnel', hex: '#3ddc97', badge: 'bg-green-100 text-green-700' },
  warning: { label: 'À surveiller', hex: '#ffb84d', badge: 'bg-amber-100 text-amber-800' },
  critical: { label: 'Critique', hex: '#ff4d5e', badge: 'bg-red-100 text-red-700' },
  stale: { label: 'Données expirées', hex: '#8a93ad', badge: 'bg-slate-200 text-slate-700' },
  pending: { label: 'En attente de données', hex: '#6ea8ff', badge: 'bg-blue-100 text-blue-700' },
  not_connected: { label: 'Non connecté', hex: '#5a627c', badge: 'bg-muted text-muted-foreground' },
};

export function isStale(monitor) {
  if (!monitor?.last_report_at) return false;
  return Date.now() - new Date(monitor.last_report_at).getTime() > STALE_AFTER_MS;
}

export function getMonitorState(monitor) {
  if (!monitor) return 'not_connected';
  const uptimeFresh =
    monitor.uptime_checked_at &&
    Date.now() - new Date(monitor.uptime_checked_at).getTime() < STALE_AFTER_MS;
  if (uptimeFresh && monitor.uptime_status === 'down') return 'critical';
  if (!monitor.last_report_at) return 'pending';
  if (isStale(monitor)) return 'stale';
  return monitor.health_status || 'warning';
}

export function countStates(sites, monitorsBySite) {
  const counts = Object.fromEntries(STATE_ORDER.map((k) => [k, 0]));
  sites.forEach((s) => {
    counts[getMonitorState(monitorsBySite[s.id])] += 1;
  });
  return counts;
}