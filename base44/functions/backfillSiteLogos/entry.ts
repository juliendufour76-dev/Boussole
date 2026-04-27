// Admin-only : parcourt tous les sites sans logo et tente de récupérer leur favicon
// via la même logique que fetchSiteLogo, en appelant la fonction interne.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin' && user.role !== 'developpeur') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const sites = await base44.asServiceRole.entities.Site.list('-updated_date', 500);
    const targets = sites.filter((s) => !s.logo_url && s.url);

    const results = [];
    for (const site of targets) {
      try {
        const res = await base44.functions.invoke('fetchSiteLogo', { url: site.url });
        const logo = res?.data?.logo_url;
        if (logo) {
          await base44.asServiceRole.entities.Site.update(site.id, { logo_url: logo });
          results.push({ id: site.id, name: site.name, logo_url: logo, status: 'ok' });
        } else {
          results.push({ id: site.id, name: site.name, status: 'no_logo' });
        }
      } catch (e) {
        results.push({ id: site.id, name: site.name, status: 'error', error: e.message });
      }
    }

    return Response.json({
      total: targets.length,
      updated: results.filter((r) => r.status === 'ok').length,
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});