import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Activity, Gauge, ShieldCheck, DatabaseBackup, Layers, RefreshCcw, AlertTriangle, AlertOctagon } from 'lucide-react';
import { MetricRow, MetricSection } from './MetricRow';

const ago = (d) => (d ? formatDistanceToNow(new Date(d), { addSuffix: true, locale: fr }) : null);
const bool = (v, goodWhen, yes = 'Oui', no = 'Non') =>
  v == null ? [null, 'neutral'] : [v ? yes : no, v === goodWhen ? 'ok' : 'bad'];
const days = (d) => (d ? (Date.now() - new Date(d).getTime()) / 86400000 : null);

export default function MonitoringSections({ monitor: m }) {
  const https = bool(m.https, true);
  const debug = bool(m.debug_mode, false, 'Activé', 'Désactivé');
  const fileEdit = bool(m.file_edit_disabled, true, 'Désactivé', 'Activé');
  const adminUser = bool(m.admin_username_exists, false, 'Présent', 'Absent');
  const backupAge = days(m.last_backup_at);
  const pluginUpdates = m.plugin_updates || [];

  return (
    <div className="space-y-3">
      {(m.alerts || []).length > 0 && (
        <div className="space-y-1.5">
          {m.alerts.map((a, i) => (
            <div key={i} className={`flex items-start gap-2 text-xs rounded-xl px-3 py-2 ${a.level === 'critical' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
              {a.level === 'critical' ? <AlertOctagon className="w-3.5 h-3.5 mt-0.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
              {a.message}
            </div>
          ))}
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-3">
        <MetricSection icon={Activity} title="Disponibilité">
          <MetricRow label="Statut" value={m.uptime_status ? (m.uptime_status === 'up' ? 'En ligne' : 'Hors ligne') : null} tone={m.uptime_status === 'up' ? 'ok' : 'bad'} />
          <MetricRow label="Code HTTP" value={m.uptime_http_code} />
          <MetricRow label="Temps de réponse" value={m.uptime_response_ms != null ? `${m.uptime_response_ms} ms` : null} tone={m.uptime_response_ms > 2000 ? 'warn' : 'neutral'} />
          <MetricRow label="Dernier contrôle" value={ago(m.uptime_checked_at)} />
        </MetricSection>
        <MetricSection icon={Gauge} title="Performances">
          <MetricRow label="Chargement accueil" value={m.page_load_ms != null ? `${m.page_load_ms} ms` : null} tone={m.page_load_ms > 3000 ? 'warn' : 'neutral'} />
          <MetricRow label="Base de données" value={m.db_size_mb != null ? `${m.db_size_mb} Mo` : null} />
          <MetricRow label="Disque libre" value={m.disk_free_mb != null ? `${Math.round(m.disk_free_mb)} Mo` : null} tone={m.disk_free_mb != null && m.disk_free_mb < 1024 ? 'warn' : 'neutral'} />
          <MetricRow label="Limite mémoire" value={m.memory_limit} />
        </MetricSection>
        <MetricSection icon={ShieldCheck} title="Sécurité">
          <MetricRow label="HTTPS" value={https[0]} tone={https[1]} />
          <MetricRow label="Mode debug" value={debug[0]} tone={debug[1]} />
          <MetricRow label="Éditeur de fichiers" value={fileEdit[0]} tone={fileEdit[1]} />
          <MetricRow label="Compte « admin »" value={adminUser[0]} tone={adminUser[1]} />
          <MetricRow label="Administrateurs" value={m.admin_users_count} />
        </MetricSection>
        <MetricSection icon={DatabaseBackup} title="Sauvegardes">
          <MetricRow label="Dernière sauvegarde" value={ago(m.last_backup_at)} tone={backupAge == null ? 'neutral' : backupAge > 7 ? 'bad' : backupAge > 2 ? 'warn' : 'ok'} />
          <MetricRow label="Outil" value={m.backup_plugin || (m.last_report_at ? 'Aucun détecté' : null)} />
        </MetricSection>
        <MetricSection icon={Layers} title="Versions">
          <MetricRow label="WordPress" value={m.wp_version} />
          <MetricRow label="PHP" value={m.php_version} />
          <MetricRow label="MySQL" value={m.mysql_version} />
          <MetricRow label="Thème" value={m.theme_name ? `${m.theme_name} ${m.theme_version || ''}` : null} />
          <MetricRow label="Plugin UpSite" value={m.plugin_version} />
        </MetricSection>
        <MetricSection icon={RefreshCcw} title="Mises à jour">
          <MetricRow label="Cœur WordPress" value={m.core_update_available == null ? null : m.core_update_available ? `→ ${m.core_latest_version || 'disponible'}` : 'À jour'} tone={m.core_update_available ? 'warn' : 'ok'} />
          <MetricRow label="Extensions" value={m.last_report_at ? `${pluginUpdates.length} en attente` : null} tone={pluginUpdates.length ? 'warn' : 'ok'} />
          <MetricRow label="Thèmes" value={m.theme_updates_count != null ? `${m.theme_updates_count} en attente` : null} tone={m.theme_updates_count ? 'warn' : 'ok'} />
          {pluginUpdates.length > 0 && (
            <ul className="pt-2 text-[11px] text-muted-foreground space-y-0.5">
              {pluginUpdates.slice(0, 8).map((p, i) => (
                <li key={i} className="truncate">{p.name} · {p.current} → {p.latest}</li>
              ))}
            </ul>
          )}
        </MetricSection>
      </div>
    </div>
  );
}