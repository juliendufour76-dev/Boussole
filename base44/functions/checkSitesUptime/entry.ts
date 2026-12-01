import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { computeHealth } from '../../shared/monitoringHealth.ts';

async function probe(url) {
  const start = Date.now();
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'UpSite-Monitor/1.0' } });
    await res.body?.cancel();
    return { uptime_status: res.status < 500 ? 'up' : 'down', uptime_http_code: res.status, uptime_response_ms: Date.now() - start, uptime_error: null };
  } catch (e) {
    return { uptime_status: 'down', uptime_http_code: null, uptime_response_ms: null, uptime_error: e.name === 'TimeoutError' ? 'délai dépassé' : 'connexion impossible' };
  }
}

// Contrôle de disponibilité des sites connectés (appelé toutes les heures par un workflow).
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const monitors = await base44.asServiceRole.entities.SiteMonitor.list('-updated_date', 500);
    const ids = monitors.map((m) => m.site_id);
    const sites = ids.length ? await base44.asServiceRole.entities.Site.filter({ id: { $in: ids } }) : [];
    const urlBySite = Object.fromEntries(sites.map((s) => [s.id, s.url]));

    let checked = 0;
    for (let i = 0; i < monitors.length; i += 6) {
      const batch = monitors.slice(i, i + 6).filter((m) => urlBySite[m.site_id]);
      await Promise.allSettled(
        batch.map(async (m) => {
          const raw = urlBySite[m.site_id];
          const url = /^https?:\/\//.test(raw) ? raw : 'https://' + raw;
          const result = { ...(await probe(url)), uptime_checked_at: new Date().toISOString() };
          await base44.asServiceRole.entities.SiteMonitor.update(m.id, { ...result, ...computeHealth({ ...m, ...result }) });
          checked += 1;
        })
      );
    }
    return Response.json({ checked });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}