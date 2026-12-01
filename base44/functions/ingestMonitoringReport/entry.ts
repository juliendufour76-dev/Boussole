import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { sanitizeReport, computeHealth, sha256Hex, safeEqual } from '../../shared/monitoringHealth.ts';

// Point d'entrée public appelé par le plugin WordPress « UpSite Monitor ».
// Authentification : clé « <site_id>.<secret> » comparée à l'empreinte stockée.
export default async function (req) {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const key = typeof body.key === 'string' ? body.key.trim() : '';
    const [siteId, secret] = key.split('.');
    if (!siteId || !secret || secret.length !== 64) return Response.json({ error: 'Clé invalide' }, { status: 401 });

    const found = await base44.asServiceRole.entities.SiteMonitor.filter({ site_id: siteId });
    const monitor = found[0];
    if (!monitor?.key_hash || !safeEqual(await sha256Hex(key), monitor.key_hash)) {
      return Response.json({ error: 'Clé invalide' }, { status: 401 });
    }
    if (!body.report || typeof body.report !== 'object') return Response.json({ error: 'report requis' }, { status: 400 });

    const now = new Date().toISOString();
    const data = { ...sanitizeReport(body.report), last_report_at: now, connected_at: monitor.connected_at || now };
    const health = computeHealth({ ...monitor, ...data });
    await base44.asServiceRole.entities.SiteMonitor.update(monitor.id, { ...data, ...health });

    return Response.json({ ok: true, health_status: health.health_status });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}