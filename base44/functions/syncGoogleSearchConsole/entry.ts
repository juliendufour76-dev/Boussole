import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

/**
 * Synchronise les KPI Google Search Console pour tous les sites référencés.
 *
 * Utilise le connecteur partagé `google_search_console` (le compte Google
 * autorisé doit avoir accès aux propriétés GSC concernées).
 *
 * Stratégie de matching :
 *  1. Si le Site a un `gsc_property` explicite → utilise cette propriété.
 *  2. Sinon, tente de trouver une propriété qui correspond au champ `url`
 *     (matching domaine — supporte les propriétés `sc-domain:` et URL).
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_search_console');
    if (!accessToken) {
      return Response.json({ error: 'Connecteur GSC non autorisé' }, { status: 400 });
    }

    // 1. Liste des propriétés accessibles par le compte connecté
    const sitesRes = await fetch('https://searchconsole.googleapis.com/webmasters/v3/sites', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!sitesRes.ok) {
      const txt = await sitesRes.text();
      return Response.json({ error: 'GSC list failed', details: txt }, { status: 500 });
    }
    const sitesData = await sitesRes.json();
    const properties = (sitesData.siteEntry || []).map((s) => s.siteUrl);

    // 2. Sites à synchroniser
    const allSites = await base44.asServiceRole.entities.Site.list('-updated_date', 500);

    const today = new Date();
    const end = today.toISOString().slice(0, 10);
    const startDate = new Date(today.getTime() - 28 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const results = [];

    for (const site of allSites) {
      const property = resolveProperty(site, properties);

      if (!property) {
        await base44.asServiceRole.entities.Site.update(site.id, {
          gsc_sync_status: 'no_access',
          gsc_last_sync: new Date().toISOString(),
        });
        results.push({ site_id: site.id, name: site.name, status: 'no_access' });
        continue;
      }

      try {
        // Performance (clics / impressions / CTR / position) sur 28j
        const perfRes = await fetch(
          `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ startDate, endDate: end, dimensions: [] }),
          }
        );
        const perfData = perfRes.ok ? await perfRes.json() : { rows: [] };
        const row = (perfData.rows && perfData.rows[0]) || {};

        // Pages indexées via les sitemaps
        let indexedPages = 0;
        const smRes = await fetch(
          `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/sitemaps`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (smRes.ok) {
          const smData = await smRes.json();
          const sitemaps = smData.sitemap || [];
          for (const sm of sitemaps) {
            const contents = sm.contents || [];
            for (const c of contents) {
              indexedPages += Number(c.indexed || 0);
            }
          }
        }

        await base44.asServiceRole.entities.Site.update(site.id, {
          gsc_property: property,
          gsc_clicks_28d: Math.round(row.clicks || 0),
          gsc_impressions_28d: Math.round(row.impressions || 0),
          gsc_ctr_28d: row.ctr ? Number((row.ctr * 100).toFixed(2)) : 0,
          gsc_position_28d: row.position ? Number(row.position.toFixed(1)) : 0,
          gsc_indexed_pages: indexedPages,
          gsc_last_sync: new Date().toISOString(),
          gsc_sync_status: 'ok',
        });

        results.push({
          site_id: site.id,
          name: site.name,
          status: 'ok',
          property,
          clicks: row.clicks || 0,
          impressions: row.impressions || 0,
        });
      } catch (e) {
        await base44.asServiceRole.entities.Site.update(site.id, {
          gsc_sync_status: 'error',
          gsc_last_sync: new Date().toISOString(),
        });
        results.push({ site_id: site.id, name: site.name, status: 'error', error: e.message });
      }
    }

    const summary = {
      total: results.length,
      ok: results.filter((r) => r.status === 'ok').length,
      no_access: results.filter((r) => r.status === 'no_access').length,
      error: results.filter((r) => r.status === 'error').length,
    };

    return Response.json({ success: true, summary, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});

function resolveProperty(site, properties) {
  if (site.gsc_property && properties.includes(site.gsc_property)) {
    return site.gsc_property;
  }
  if (!site.url) return null;

  let host;
  try {
    const u = new URL(site.url.startsWith('http') ? site.url : `https://${site.url}`);
    host = u.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }

  // Priorité aux propriétés sc-domain: (couvre tous les sous-domaines + protocoles)
  const domainMatch = properties.find(
    (p) => p.startsWith('sc-domain:') && p.slice('sc-domain:'.length).toLowerCase() === host
  );
  if (domainMatch) return domainMatch;

  // Sinon URL property exacte
  const urlMatch = properties.find((p) => {
    if (!p.startsWith('http')) return false;
    try {
      const ph = new URL(p).hostname.replace(/^www\./, '').toLowerCase();
      return ph === host;
    } catch {
      return false;
    }
  });
  return urlMatch || null;
}