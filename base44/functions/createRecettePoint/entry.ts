// Creates a recettage (UAT) point for a site — from the client portal OR from the team interface.
// - Client path: site_id + access_token, verified against the Site record. Client author fields are not trusted.
// - Agency path: authenticated session with a maintenance role (admin/manager/developpeur).
// Allocates a readable point number from MaintenanceSettings, then posts ONE Slack message
// per point (via notifyRecettePointSlackBot, best effort).
// Returns: { success, point_id, point_number, site_name }
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

const AGENCY_ROLES = ['admin', 'manager', 'developpeur'];

function buildOrigin(req) {
  try {
    const origin = req.headers.get('origin') || req.headers.get('referer') || '';
    return origin ? new URL(origin).origin : '';
  } catch {
    return '';
  }
}

export default async function (req) {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const {
      site_id,
      access_token,
      title,
      description,
      type = 'anomaly',
      priority = 'medium',
      environment = 'recettage',
      page_url,
      browser,
      device,
      attachments = [],
      requester_name,
      requester_email,
      assignee_email: requestedAssigneeEmail,
      assignee_name: requestedAssigneeName,
    } = body || {};

    if (!title || !site_id) {
      return Response.json({ error: 'Champs manquants' }, { status: 400 });
    }

    const site = await base44.asServiceRole.entities.Site.get(site_id).catch(() => null);
    if (!site) {
      return Response.json({ error: 'Site introuvable' }, { status: 404 });
    }

    let authorType = 'client';
    let requesterName = requester_name;
    let requesterEmail = requester_email;

    if (access_token) {
      // Client path — verify possession of the site access token.
      if (!site.access_token || site.access_token !== String(access_token)) {
        return Response.json({ error: 'Accès non autorisé' }, { status: 403 });
      }
      authorType = 'client';
      requesterName = site.client_contact_name || site.client_name || 'Client';
      requesterEmail = site.client_email || requester_email;
    } else {
      // Agency path — require an authenticated session with a maintenance role.
      const me = await base44.auth.me();
      if (!me) return Response.json({ error: 'Authentification requise' }, { status: 401 });
      const role = String(me.role || '').toLowerCase();
      if (!AGENCY_ROLES.includes(role)) {
        // Rôle « recetteur » : uniquement sur les sites qui lui sont assignés.
        if (role !== 'recetteur') {
          return Response.json({ error: 'Rôle insuffisant pour cette action' }, { status: 403 });
        }
        const assigned = Array.isArray(site.assigned_recetteurs) &&
          site.assigned_recetteurs.some(
            (e) => String(e).trim().toLowerCase() === String(me.email).toLowerCase()
          );
        if (!assigned) {
          return Response.json({ error: 'Site non assigné à ce recetteur' }, { status: 403 });
        }
      }
      authorType = 'agency';
      requesterName = requester_name || me.full_name || me.email;
      requesterEmail = requester_email || me.email;
    }

    if (!requesterEmail) {
      return Response.json({ error: 'E-mail émetteur manquant' }, { status: 400 });
    }

    // Allocate the next point number from MaintenanceSettings (best effort).
    let pointNumber = null;
    try {
      const settingsList = await base44.asServiceRole.entities.MaintenanceSettings.list();
      let settings = settingsList[0];
      if (!settings) {
        settings = await base44.asServiceRole.entities.MaintenanceSettings.create({
          next_recette_number: 2,
        });
        pointNumber = 1;
      } else {
        pointNumber = settings.next_recette_number || 1;
        await base44.asServiceRole.entities.MaintenanceSettings.update(settings.id, {
          next_recette_number: pointNumber + 1,
        });
      }
    } catch (e) {
      console.error('Point number allocation failed:', e?.message);
    }

    // Assignation : choix explicite du dev, sinon dev référent du site.
    const assigneeEmail = requestedAssigneeEmail || site.agency_owner_email || '';
    const assigneeName =
      requestedAssigneeName ||
      site.agency_owner_name ||
      (site.agency_owner_email ? site.agency_owner_email.split('@')[0] : '');

    const created = await base44.asServiceRole.entities.RecettePoint.create({
      site_id: site.id,
      title,
      description,
      type,
      priority,
      environment,
      page_url,
      browser,
      device,
      attachments,
      status: 'todo',
      point_number: pointNumber,
      requester_name: requesterName,
      requester_email: String(requesterEmail).toLowerCase(),
      author_type: authorType,
      assignee_email: assigneeEmail,
      assignee_name: assigneeName,
    });

    // Slack: one message per point, in the dedicated recettage format (best effort).
    const origin = buildOrigin(req);
    try {
      const isSiteOwner =
        assigneeEmail && site.agency_owner_email &&
        assigneeEmail.toLowerCase() === String(site.agency_owner_email).toLowerCase();
      await base44.asServiceRole.functions.invoke('notifyRecettePointSlackBot', {
        point_id: created.id,
        point_number: pointNumber,
        title,
        type,
        priority,
        environment,
        browser,
        device,
        page_url,
        site_name: site.name,
        site_url: site.url,
        requester_name: requesterName,
        assignee_name: assigneeName,
        assignee_slack_id: isSiteOwner ? site.agency_owner_slack_id : null,
        attachments,
        point_url: origin ? `${origin}/maintenance/recettage?point=${created.id}` : '',
      });
    } catch (e) {
      console.error('Slack bot notify failed:', e?.message);
    }

    return Response.json({
      success: true,
      point_id: created.id,
      point_number: pointNumber,
      site_name: site.name,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}