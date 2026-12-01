import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { sha256Hex } from '../../shared/monitoringHealth.ts';

const ALLOWED = ['admin', 'manager', 'developpeur'];

// Génère (ou régénère) la clé de connexion du plugin WordPress pour un site.
// La clé n'est renvoyée qu'une seule fois ; seule son empreinte est stockée.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!ALLOWED.includes(user.role)) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { site_id } = await req.json().catch(() => ({}));
    if (!site_id || typeof site_id !== 'string') return Response.json({ error: 'site_id requis' }, { status: 400 });
    const site = await base44.asServiceRole.entities.Site.get(site_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!site) return Response.json({ error: 'Site introuvable' }, { status: 404 });

    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const secret = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    const key = site_id + '.' + secret;
    const now = new Date().toISOString();
    const patch = { key_hash: await sha256Hex(key), key_created_at: now };

    const existing = await base44.asServiceRole.entities.SiteMonitor.filter({ site_id });
    const monitor = existing[0]
      ? await base44.asServiceRole.entities.SiteMonitor.update(existing[0].id, patch)
      : await base44.asServiceRole.entities.SiteMonitor.create({ site_id, ...patch });

    return Response.json({ key, monitor });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}