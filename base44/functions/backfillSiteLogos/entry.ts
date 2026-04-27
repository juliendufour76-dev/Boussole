// Admin-only : parcourt tous les sites sans logo et tente de récupérer leur favicon.
// Logique inlinée depuis fetchSiteLogo (l'invocation cross-function n'est pas autorisée ici).
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

function resolveUrl(base, src) {
  try { return new URL(src, base).toString(); } catch { return null; }
}

function extractLogoCandidates(html, baseUrl) {
  const out = [];
  const matches = html.match(/<link[^>]+>/gi) || [];
  for (const tag of matches) {
    const relMatch = tag.match(/rel\s*=\s*["']([^"']+)["']/i);
    const hrefMatch = tag.match(/href\s*=\s*["']([^"']+)["']/i);
    if (!relMatch || !hrefMatch) continue;
    const rel = relMatch[1].toLowerCase();
    if (rel.includes('apple-touch-icon')) out.push({ priority: 1, url: hrefMatch[1] });
    else if (rel === 'icon' || rel.includes('shortcut icon') || rel === 'mask-icon') {
      out.push({ priority: 2, url: hrefMatch[1] });
    }
  }
  const ogMatch = html.match(/<meta[^>]+property\s*=\s*["']og:image["'][^>]*content\s*=\s*["']([^"']+)["']/i);
  if (ogMatch) out.push({ priority: 3, url: ogMatch[1] });
  return out
    .map((c) => ({ ...c, url: resolveUrl(baseUrl, c.url) }))
    .filter((c) => c.url)
    .sort((a, b) => a.priority - b.priority);
}

async function fetchLogoForUrl(url) {
  let normalized = url.trim();
  if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized;

  let html = '';
  let baseUrl = normalized;
  try {
    const res = await fetch(normalized, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; BoussoleMaintenanceBot/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
    });
    baseUrl = res.url || normalized;
    html = await res.text();
  } catch {
    // ignore, fallback below
  }

  const candidates = html ? extractLogoCandidates(html, baseUrl) : [];
  for (const c of candidates) {
    try {
      const head = await fetch(c.url, { method: 'HEAD' });
      if (head.ok) return c.url;
    } catch { /* try next */ }
  }

  const faviconUrl = resolveUrl(baseUrl, '/favicon.ico');
  if (faviconUrl) {
    try {
      const head = await fetch(faviconUrl, { method: 'HEAD' });
      if (head.ok) return faviconUrl;
    } catch { /* fall through */ }
  }

  try {
    const host = new URL(baseUrl).hostname;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
  } catch {
    return null;
  }
}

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
        const logo = await fetchLogoForUrl(site.url);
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