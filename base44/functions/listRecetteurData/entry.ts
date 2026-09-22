// Périmètre du rôle « recetteur » : retourne uniquement les sites qui lui sont
// assignés (nom + logo uniquement, pas de données client/contrat) et les points
// de recettage de ces sites. Les autres membres de l'équipe utilisent l'accès
// direct aux entités (RLS) — cette fonction est réservée au rôle recetteur.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Authentification requise' }, { status: 401 });
    if (String(me.role || '').toLowerCase() !== 'recetteur') {
      return Response.json({ error: 'Réservé au rôle recetteur' }, { status: 403 });
    }

    const email = String(me.email);
    const sites = await base44.asServiceRole.entities.Site.filter(
      { assigned_recetteurs: { $in: [email, email.toLowerCase()] } },
      '-updated_date',
      200
    );

    const siteIds = sites.map((s) => s.id);
    const points = siteIds.length
      ? await base44.asServiceRole.entities.RecettePoint.filter(
          { site_id: { $in: siteIds } },
          '-created_date',
          500
        )
      : [];

    return Response.json({
      sites: sites.map((s) => ({ id: s.id, name: s.name, logo_url: s.logo_url || '' })),
      points,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}