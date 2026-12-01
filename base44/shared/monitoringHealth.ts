// Logique partagée de supervision : validation des remontées du plugin et calcul de l'état de santé.

const STR = ['plugin_version', 'wp_version', 'php_version', 'mysql_version', 'theme_name', 'theme_version', 'core_latest_version', 'memory_limit', 'backup_plugin'];
const NUM = ['theme_updates_count', 'active_plugins_count', 'admin_users_count', 'page_load_ms', 'db_size_mb', 'disk_free_mb'];
const BOOL = ['https', 'core_update_available', 'debug_mode', 'file_edit_disabled', 'admin_username_exists'];

const str = (v, max = 120) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

export function sanitizeReport(r) {
  const out = {};
  STR.forEach((k) => { out[k] = str(r[k]); });
  NUM.forEach((k) => {
    const n = typeof r[k] === 'number' ? r[k] : Number(r[k]);
    out[k] = r[k] != null && Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null;
  });
  BOOL.forEach((k) => { out[k] = typeof r[k] === 'boolean' ? r[k] : null; });
  const backup = r.last_backup_at ? new Date(r.last_backup_at) : null;
  out.last_backup_at = backup && !isNaN(backup.getTime()) ? backup.toISOString() : null;
  out.plugin_updates = Array.isArray(r.plugin_updates)
    ? r.plugin_updates.slice(0, 100).map((p) => ({ name: str(p?.name) || '?', current: str(p?.current, 40) || '', latest: str(p?.latest, 40) || '' }))
    : [];
  return out;
}

export function computeHealth(m) {
  const alerts = [];
  const crit = (message) => alerts.push({ level: 'critical', message });
  const warn = (message) => alerts.push({ level: 'warning', message });

  if (m.uptime_status === 'down') {
    crit('Site injoignable' + (m.uptime_error ? ' (' + m.uptime_error + ')' : m.uptime_http_code ? ' (HTTP ' + m.uptime_http_code + ')' : ''));
  }
  if (m.last_report_at) {
    if (m.https === false) crit("Le site n'est pas servi en HTTPS");
    if (!m.last_backup_at) {
      warn('Aucune sauvegarde détectée');
    } else {
      const days = (Date.now() - new Date(m.last_backup_at).getTime()) / 86400000;
      if (days > 7) crit('Dernière sauvegarde il y a ' + Math.floor(days) + ' jours');
      else if (days > 2) warn('Dernière sauvegarde il y a ' + Math.floor(days) + ' jours');
    }
    if (m.core_update_available) warn('Mise à jour WordPress disponible' + (m.core_latest_version ? ' (' + m.core_latest_version + ')' : ''));
    const n = (m.plugin_updates || []).length;
    if (n >= 10) crit(n + ' extensions à mettre à jour');
    else if (n > 0) warn(n + ' extension(s) à mettre à jour');
    if (m.theme_updates_count > 0) warn(m.theme_updates_count + ' thème(s) à mettre à jour');
    if (m.debug_mode) warn('Mode debug activé');
    if (m.file_edit_disabled === false) warn("L'éditeur de fichiers WordPress est activé");
    if (m.admin_username_exists) warn('Un compte « admin » existe');
    if (m.php_version && parseInt(m.php_version, 10) < 8) warn('PHP ' + m.php_version + ' obsolète');
    if (m.page_load_ms > 3000) warn("Page d'accueil lente (" + m.page_load_ms + ' ms)');
    if (m.disk_free_mb != null && m.disk_free_mb < 1024) warn('Espace disque faible');
  }
  const health_status = alerts.some((a) => a.level === 'critical') ? 'critical' : alerts.length ? 'warning' : 'ok';
  return { health_status, alerts };
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}