// Adds a message to a ticket and notifies the other party by email.
// - Agency reply → notifies the requester (client).
// - Client reply → notifies the assignee (or site owner) by email AND via Slack if configured.
// Author identity is resolved server-side (verified session or site access_token);
// client-supplied author fields are never trusted.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { resolveTicketCaller, buildOrigin } from '../../shared/maintenanceAuth.ts';

function escape(s) {
  return String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const {
      ticket_id,
      content,
      access_token,
      attachments = [],
    } = await req.json();

    if (!ticket_id || !content) {
      return Response.json({ error: 'Champs manquants' }, { status: 400 });
    }

    const ticket = await base44.asServiceRole.entities.Ticket.get(ticket_id);
    if (!ticket) return Response.json({ error: 'Ticket introuvable' }, { status: 404 });

    let caller;
    try {
      caller = await resolveTicketCaller(base44, { ticket, access_token });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 403 });
    }

    const site = caller.site || (await base44.asServiceRole.entities.Site.get(ticket.site_id).catch(() => null));
    const author_name = caller.author_name;
    const author_email = caller.author_email;
    const author_type = caller.author_type;

    const message = await base44.asServiceRole.entities.TicketMessage.create({
      ticket_id,
      site_id: ticket.site_id,
      author_name,
      author_email: author_email ? String(author_email).toLowerCase() : null,
      author_type,
      kind: 'message',
      content,
      attachments,
    });

    const url = `${buildOrigin(req)}/maintenance/ticket?id=${ticket_id}`;
    const subject = `[Ticket #${ticket.ticket_number || ''}] ${ticket.title}`;

    // Email the other party (best effort)
    try {
      let recipient = null;
      let intro = '';
      if (author_type === 'agency') {
        recipient = ticket.requester_email;
        intro = `Bonjour, vous avez une nouvelle réponse de l'équipe sur votre ticket "${escape(ticket.title)}".`;
      } else if (author_type === 'client') {
        recipient = ticket.assignee_email || site?.agency_owner_email;
        intro = `Nouveau message client sur le ticket "${escape(ticket.title)}".`;
      }
      if (recipient) {
        const html = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; color: #0a2126;">
            <div style="background: #efe8e0; padding: 24px; border-radius: 16px;">
              <div style="font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; color: #f85126; margin-bottom: 8px;">UpSite · Maintenance</div>
              <h1 style="font-size: 20px; margin: 0 0 12px;">${escape(ticket.title)}</h1>
              <p style="font-size: 14px; opacity: 0.7; margin: 0 0 16px;">${intro}</p>
              <div style="background: #fff; padding: 16px; border-radius: 12px; font-size: 14px; line-height: 1.5; white-space: pre-wrap;">${escape(content)}</div>
              <p style="font-size: 13px; margin: 20px 0 0;">— ${escape(author_name || 'UpSite')}</p>
              <a href="${url}" style="display: inline-block; margin-top: 20px; background: #f85126; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 500;">Répondre dans UpSite</a>
            </div>
            <p style="text-align: center; font-size: 11px; opacity: 0.5; margin-top: 16px;">UpSite — Outil de maintenance</p>
          </div>`;
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: recipient,
          subject,
          body: html,
          from_name: 'UpSite · Maintenance',
        });
      }
    } catch (e) {
      console.error('Email notify failed:', e?.message);
    }

    // Slack notify when client replies (best effort)
    if (author_type === 'client') {
      try {
        const settingsList = await base44.asServiceRole.entities.MaintenanceSettings.list();
        const webhook = settingsList[0]?.slack_webhook_url;
        if (webhook) {
          const mention = site?.agency_owner_slack_id ? ` <@${site.agency_owner_slack_id}>` : '';
          await fetch(webhook, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text:
                `💬 *Nouvelle réponse client* sur #${ticket.ticket_number || ''} – ${ticket.title}${mention}\n` +
                `*Site :* ${site?.name || ''}\n🔗 ${url}`,
            }),
          });
        }
      } catch (e) {
        console.error('Slack notify failed:', e?.message);
      }
    }

    return Response.json({ success: true, message });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});