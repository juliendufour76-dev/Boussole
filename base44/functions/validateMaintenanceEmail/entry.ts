// Validates a client email and returns associated maintenance sites for the dedicated client portal.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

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

    return Response.json({
      authorized: true,
      display_name: sites[0].client_contact_name || sites[0].client_name || cleaned.split('@')[0],
      sites: sites.map((s) => ({
        id: s.id,
        name: s.name,
        url: s.url,
        access_token: s.access_token,
      })),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});