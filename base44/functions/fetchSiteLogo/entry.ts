// Scrape the home page of a website to extract the best available logo / favicon.
// Strategy:
//  1. Fetch the HTML of the URL.
//  2. Parse <link rel="icon" | "apple-touch-icon" | "shortcut icon"> and og:image.
//  3. Resolve relative URLs against the base URL.
//  4. Return the most likely logo URL, fallback to /favicon.ico, then to Google's favicon service.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

function resolveUrl(base, src) {
  try {
    return new URL(src, base).toString();
  } catch {
    return null;
  }
}

function extractLogoCandidates(html, baseUrl) {
  const out = [];
  const linkRegex = /<link[^>]+>/gi;
  const matches = html.match(linkRegex) || [];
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
  // og:image / twitter:image as fallback (often a big logo / brand image)
  const ogMatch = html.match(/<meta[^>]+property\s*=\s*["']og:image["'][^>]*content\s*=\s*["']([^"']+)["']/i);
  if (ogMatch) out.push({ priority: 3, url: ogMatch[1] });

  return out
    .map((c) => ({ ...c, url: resolveUrl(baseUrl, c.url) }))
    .filter((c) => c.url)
    .sort((a, b) => a.priority - b.priority);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { url } = await req.json();
    if (!url) return Response.json({ error: 'URL manquante' }, { status: 400 });

    let normalized = url.trim();
    if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized;

    let html = '';
    let baseUrl = normalized;
    try {
      const res = await fetch(normalized, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; BoussoleMaintenanceBot/1.0; +https://boussole.app)',
          Accept: 'text/html,application/xhtml+xml',
        },
        redirect: 'follow',
      });
      baseUrl = res.url || normalized;
      html = await res.text();
    } catch (e) {
      // Network error → fall back to Google service
    }

    const candidates = html ? extractLogoCandidates(html, baseUrl) : [];

    // Verify that the first candidate is reachable; if not, try the next one.
    for (const c of candidates) {
      try {
        const head = await fetch(c.url, { method: 'HEAD' });
        if (head.ok) {
          return Response.json({ logo_url: c.url, source: 'html' });
        }
      } catch {
        // Try next
      }
    }

    // Fallback 1: /favicon.ico
    const faviconUrl = resolveUrl(baseUrl, '/favicon.ico');
    if (faviconUrl) {
      try {
        const head = await fetch(faviconUrl, { method: 'HEAD' });
        if (head.ok) {
          return Response.json({ logo_url: faviconUrl, source: 'favicon' });
        }
      } catch {
        // fall through
      }
    }

    // Fallback 2: Google's favicon service (always available)
    const host = (() => {
      try {
        return new URL(baseUrl).hostname;
      } catch {
        return null;
      }
    })();
    if (host) {
      const google = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
      return Response.json({ logo_url: google, source: 'google' });
    }

    return Response.json({ error: 'Aucun logo trouvé' }, { status: 404 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});