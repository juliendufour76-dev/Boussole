// Résout un lien public de recettage : ?site=<access_token>.
// Les visiteurs n'ont pas de compte — la lecture directe des Sites est bloquée par les
// permissions. Cette fonction vérifie le token côté serveur et ne renvoie que les
// champs strictement nécessaires à l'affichage du formulaire public.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function (req) {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }
  try {
    const base44 = createClientFromRequest(req);
    const { access_token } = await req.json();
    if (!access_token) {
      return Response.json({ error: 'Token manquant' }, { status: 400 });
    }

    const sites = await base44.asServiceRole.entities.Site.filter({
      access_token: String(access_token),
    });
    const site = sites[0];
    if (!site || site.access_token !== String(access_token)) {
      return Response.json({ found: false }, { status: 200 });
    }

    return Response.json({
      found: true,
      site: {
        id: site.id,
        name: site.name,
        logo_url: site.logo_url || '',
        client_contact_name: site.client_contact_name || '',
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}