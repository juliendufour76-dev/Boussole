// Public endpoint: creates a maintenance ticket from the public form OR from the client portal.
// - Resolves the site by site_id (authenticated client portal) or by requester_email (public form).
// - Creates the Ticket + an initial TicketMessage (kind: 'creation').
// - Notifies Slack via the configured webhook (if set).
// Returns: { success, ticket_id, ticket_number, site_name }
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

function escape(s) {
  return String(s ?? '');
}

function buildPortalUrl(req, ticketId) {
  try {
    const origin = req.headers.get('origin') || req.headers.get('referer') || '';
    const url = origin ? new URL(origin).origin : '';
    return url ? `${url}/maintenance/ticket?id=${ticketId}` : `/maintenance/ticket?id=${ticketId}`;
  } catch {
    return `/maintenance/ticket?id=${ticketId}`;
  }
}

const TYPE_LABELS = { bug: 'Bug', evolution: 'Évolution', info: 'Info', other: 'Autre' };
const PRIORITY_LABELS = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' };
const PRIORITY_EMOJI = { low: '🟢', medium: '🟡', high: '🔴' };

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const {
      site_id,
      title,
      description,
      type = 'bug',
      priority = 'medium',
      page_url,
      requester_name,
      requester_email,
      attachments = [],
    } = body || {};

    if (!title || !requester_email) {
      return Response.json({ error: 'Champs manquants' }, { status: 400 });
    }

    // Resolve the site.
    let site = null;
    if (site_id) {
      site = await base44.asServiceRole.entities.Site.get(site_id);
    } else {
      const matches = await base44.asServiceRole.entities.Site.filter({
        client_email: String(requester_email).toLowerCase(),
      });
      site = matches[0] || null;
    }
    if (!site) {
      return Response.json(
        { error: 'Aucun site trouvé pour cette adresse e-mail' },
        { status: 404 }
      );
    }

    // Allocate the next ticket number from MaintenanceSettings (best effort).
    let ticketNumber = null;
    try {
      const settingsList = await base44.asServiceRole.entities.MaintenanceSettings.list();
      let settings = settingsList[0];
      if (!settings) {
        settings = await base44.asServiceRole.entities.MaintenanceSettings.create({
          next_ticket_number: 2,
          public_form_enabled: true,
        });
        ticketNumber = 1;
      } else {
        ticketNumber = settings.next_ticket_number || 1;
        await base44.asServiceRole.entities.MaintenanceSettings.update(settings.id, {
          next_ticket_number: ticketNumber + 1,
        });
      }
    } catch (e) {
      // Non-blocking
    }

    // Auto-assign: agency owner of the site if defined, otherwise default to Vincent Hébert.
    const defaultAssigneeEmail = 'vincent.hebert@pumpup.fr';
    const defaultAssigneeName = 'Vincent Hébert';
    const assigneeEmail = site.agency_owner_email || defaultAssigneeEmail;
    const assigneeName =
      site.agency_owner_name ||
      (site.agency_owner_email ? site.agency_owner_email.split('@')[0] : defaultAssigneeName);

    const created = await base44.asServiceRole.entities.Ticket.create({
      site_id: site.id,
      title,
      description,
      type,
      priority,
      page_url,
      requester_name,
      requester_email: String(requester_email).toLowerCase(),
      assignee_email: assigneeEmail,
      assignee_name: assigneeName,
      attachments,
      status: 'todo',
      ticket_number: ticketNumber,
    });

    // Initial system message
    await base44.asServiceRole.entities.TicketMessage.create({
      ticket_id: created.id,
      site_id: site.id,
      author_name: requester_name || requester_email,
      author_email: String(requester_email).toLowerCase(),
      author_type: 'client',
      kind: 'creation',
      content: description || 'Ticket créé.',
      attachments,
    });

    const portalUrl = buildPortalUrl(req, created.id);

    // Slack webhook notification (legacy, best effort)
    try {
      const settingsList = await base44.asServiceRole.entities.MaintenanceSettings.list();
      const webhook = settingsList[0]?.slack_webhook_url;
      if (webhook) {
        const mention = site.agency_owner_slack_id ? ` <@${site.agency_owner_slack_id}>` : '';
        const text =
          `🚨 *Nouveau Ticket #${ticketNumber || ''}* : ${escape(title)}${mention}\n` +
          `*Site :* ${escape(site.name)} (${escape(site.url || '')})\n` +
          `*Priorité :* ${PRIORITY_EMOJI[priority] || ''} ${PRIORITY_LABELS[priority] || priority}\n` +
          `*Type :* ${TYPE_LABELS[type] || type}\n` +
          `*Émetteur :* ${escape(requester_name || requester_email)}\n` +
          `🔗 ${portalUrl}`;
        await fetch(webhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
      }
    } catch (e) {
      console.error('Slack webhook notify failed:', e?.message);
    }

    // Slack Bot notification (best effort)
    try {
      await base44.asServiceRole.functions.invoke('notifyNewTicketSlackBot', {
        ticket_id: created.id,
        ticket_number: ticketNumber,
        title,
        type,
        priority,
        site_name: site.name,
        site_url: site.url,
        requester_name,
        requester_email,
        page_url,
        portal_url: portalUrl,
        agency_owner_slack_id: site.agency_owner_slack_id,
      });
    } catch (e) {
      console.error('Slack bot notify failed:', e?.message);
    }

    return Response.json({
      success: true,
      ticket_id: created.id,
      ticket_number: ticketNumber,
      site_name: site.name,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});