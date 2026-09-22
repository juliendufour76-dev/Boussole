// Mise à jour d'un point de recettage (statut, assignation du dev).
// - Équipe maintenance (admin / manager / developpeur) : accès complet.
// - Rôle « recetteur » : uniquement si le site du point lui est assigné.
// La suppression reste réservée aux admins (RLS delete).
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

const AGENCY_ROLES = ['admin', 'manager', 'developpeur'];
const VALID_STATUSES = ['todo', 'in_progress', 'fixed', 'validated'];

function isAssignedToSite(site, email) {
  if (!email || !Array.isArray(site?.assigned_recetteurs)) return false;
  return site.assigned_recetteurs.some(
    (e) => String(e).trim().toLowerCase() === String(email).toLowerCase()
  );
}

export default async function (req) {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ error: 'Authentification requise' }, { status: 401 });

    const body = await req.json();
    const { point_id, status, assignee_email = '', assignee_name = '' } = body || {};
    if (!point_id) return Response.json({ error: 'Point manquant' }, { status: 400 });
    if (status && !VALID_STATUSES.includes(status)) {
      return Response.json({ error: 'Statut invalide' }, { status: 400 });
    }

    const point = await base44.asServiceRole.entities.RecettePoint.get(point_id).catch(() => null);
    if (!point) return Response.json({ error: 'Point introuvable' }, { status: 404 });

    const role = String(me.role || '').toLowerCase();
    if (!AGENCY_ROLES.includes(role)) {
      if (role !== 'recetteur') {
        return Response.json({ error: 'Rôle insuffisant pour cette action' }, { status: 403 });
      }
      const site = await base44.asServiceRole.entities.Site.get(point.site_id).catch(() => null);
      if (!isAssignedToSite(site, me.email)) {
        return Response.json({ error: 'Site non assigné à ce recetteur' }, { status: 403 });
      }
    }

    const updated = await base44.asServiceRole.entities.RecettePoint.update(point_id, {
      status: status || point.status,
      assignee_email: String(assignee_email || ''),
      assignee_name: String(assignee_name || ''),
    });

    return Response.json({ success: true, point: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}