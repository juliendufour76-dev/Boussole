// Validates a client email and sends the maintenance access link by email.
// The access_token is NEVER returned in the HTTP response — only delivered to
// the verified email address.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { buildOrigin } from '../../shared/maintenanceAuth.ts';

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const { email } = await req.json();
    if (!email) return Response.json({ error: 'Email manquant' }, { status: 400 });

    const cleaned = String(email).toLowerCase().trim();
    const sites = await base44.asServiceRole.entities.Site.filter({ client_email: cleaned });

    if (!sites.length) {
      return Response.json({ authorized: false, reason: 'not_found' });
    }

    // Deliver the access link by email only — never return the token.
    const origin = buildOrigin(req);
    const links = sites
      .filter((s) => s.access_token)
      .map(
        (s) =>
          `<li style="margin:8px 0;"><a href="${origin}/maintenance/client?token=${encodeURIComponent(s.access_token)}" style="display:inline-block;background:#f85126;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:500;">${escapeHtml(s.name || 'Site')}</a></li>`
      )
      .join('');

    if (links) {
      const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;color:#0a2126;">
          <div style="background:#efe8e0;padding:24px;border-radius:16px;">
            <div style="font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#f85126;margin-bottom:8px;">UpSite · Maintenance</div>
            <h1 style="font-size:20px;margin:0 0 12px;">Votre accès maintenance</h1>
            <p style="font-size:14px;opacity:0.7;margin:0 0 16px;line-height:1.6;">Cliquez sur votre site ci-dessous pour accéder à votre espace maintenance. Ce lien est personnel, ne le transférez pas.</p>
            <ul style="list-style:none;margin:0 0 16px;padding:0;">${links}</ul>
            <p style="font-size:12px;opacity:0.5;margin:0;">— L'équipe UpSite</p>
          </div>
        </div>`;
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: cleaned,
          subject: 'Votre accès UpSite Maintenance',
          body: html,
          from_name: 'UpSite · Maintenance',
        });
      } catch (e) {
        console.error('Access email failed:', e?.message);
      }
    }

    return Response.json({
      authorized: true,
      email_sent: true,
      display_name: sites[0].client_contact_name || sites[0].client_name || cleaned.split('@')[0],
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});