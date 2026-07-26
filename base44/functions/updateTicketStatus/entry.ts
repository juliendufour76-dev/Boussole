// Updates a ticket's status / assignee / priority / due_date and logs a system message.
// When the status transitions to "validated", an automatic closure e-mail is sent
// to the original requester (the e-mail provided in the form).
// Restricted to authenticated agency users (admin / manager / developpeur).
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { resolveTicketCaller } from '../../shared/maintenanceAuth.ts';

const STATUS_LABELS = {
  todo: 'À faire',
  in_progress: 'En cours',
  waiting_validation: 'En attente validation client',
  validated: 'Validé · archivé',
};

const TYPE_LABELS = { bug: '🐛 Bug', evolution: '✨ Évolution', info: 'ℹ️ Information', other: '📌 Autre' };
const PRIORITY_LABELS = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' };

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildWaitingValidationEmail({ ticket, site }) {
  const subject = `[Ticket #${ticket.ticket_number || '—'}] Votre demande a été traitée par nos équipes`;
  const now = new Date();
  const dateStr = now.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const body = `
<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#efe8e0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0a2126;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efe8e0;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(10,33,38,0.06);">

        <tr><td style="background:#0a2126;padding:28px 32px;color:#ffffff;">
          <div style="font-size:11px;letter-spacing:0.15em;text-transform:uppercase;opacity:0.6;margin-bottom:6px;">Pump up · Maintenance</div>
          <div style="font-size:22px;font-weight:600;line-height:1.3;">Votre demande a été traitée 🛠️</div>
        </td></tr>

        <tr><td style="padding:28px 32px 8px 32px;">
          <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;">Bonjour ${escapeHtml(ticket.requester_name || '')},</p>
          <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;">
            Bonne nouvelle : votre demande de maintenance a été <strong>prise en charge et traitée par notre équipe de développement</strong> le <strong>${escapeHtml(dateStr)}</strong>.
          </p>
          <p style="margin:0 0 8px 0;font-size:15px;line-height:1.6;">
            Vous pouvez dès à présent <strong>vérifier le résultat</strong> sur votre site. Si tout vous convient, n'hésitez pas à valider le ticket depuis votre espace maintenance ; sinon, répondez simplement à ce message pour rouvrir la discussion.
          </p>
        </td></tr>

        <tr><td style="padding:0 32px 8px 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3ed;border:1px solid rgba(10,33,38,0.08);border-radius:12px;">
            <tr><td style="padding:18px 20px;">
              <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#0a2126;opacity:0.55;margin-bottom:8px;">
                Ticket #${escapeHtml(ticket.ticket_number || '—')}${site?.name ? ' · ' + escapeHtml(site.name) : ''}
              </div>
              <div style="font-size:17px;font-weight:600;line-height:1.4;color:#0a2126;margin-bottom:12px;">
                ${escapeHtml(ticket.title || '')}
              </div>
              ${
                ticket.page_url
                  ? `<div style="font-size:13px;line-height:1.6;color:#0a2126;opacity:0.8;">Page concernée :<br><a href="${escapeHtml(ticket.page_url)}" style="color:#f85126;text-decoration:none;">${escapeHtml(ticket.page_url)}</a></div>`
                  : ''
              }
            </td></tr>
          </table>
        </td></tr>

        <tr><td style="padding:24px 32px 8px 32px;">
          <p style="margin:0 0 4px 0;font-size:14px;line-height:1.6;color:#0a2126;opacity:0.85;">
            Merci pour votre confiance,
          </p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#0a2126;font-weight:600;">
            L'équipe Pump up
          </p>
        </td></tr>

        <tr><td style="background:#0a2126;color:#ffffff;padding:18px 32px;font-size:11px;line-height:1.6;opacity:0.85;">
          Pump up · Service maintenance — <a href="tel:+33278770774" style="color:#ffffff;text-decoration:underline;">02 78 77 07 74</a>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body></html>`;

  return { subject, body };
}

function buildClosedEmail({ ticket, site }) {
  const subject = `[Ticket #${ticket.ticket_number || '—'}] Votre demande a été traitée et clôturée`;
  const validatedAt = ticket.validated_at ? new Date(ticket.validated_at) : new Date();
  const validatedStr = validatedAt.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const body = `
<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#efe8e0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0a2126;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efe8e0;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(10,33,38,0.06);">

        <tr><td style="background:#0a2126;padding:28px 32px;color:#ffffff;">
          <div style="font-size:11px;letter-spacing:0.15em;text-transform:uppercase;opacity:0.6;margin-bottom:6px;">Pump up · Maintenance</div>
          <div style="font-size:22px;font-weight:600;line-height:1.3;">Votre ticket a été traité ✅</div>
        </td></tr>

        <tr><td style="padding:28px 32px 8px 32px;">
          <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;">Bonjour ${escapeHtml(ticket.requester_name || '')},</p>
          <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;">
            Votre demande de maintenance a été <strong>traitée et clôturée</strong> par notre équipe le <strong>${escapeHtml(validatedStr)}</strong>.
            Vous trouverez ci-dessous le récapitulatif du ticket.
          </p>
        </td></tr>

        <tr><td style="padding:0 32px 8px 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3ed;border:1px solid rgba(10,33,38,0.08);border-radius:12px;">
            <tr><td style="padding:18px 20px;">
              <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#0a2126;opacity:0.55;margin-bottom:8px;">
                Ticket #${escapeHtml(ticket.ticket_number || '—')}${site?.name ? ' · ' + escapeHtml(site.name) : ''}
              </div>
              <div style="font-size:17px;font-weight:600;line-height:1.4;color:#0a2126;margin-bottom:12px;">
                ${escapeHtml(ticket.title || '')}
              </div>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;line-height:1.7;color:#0a2126;">
                <tr>
                  <td style="padding:4px 0;width:110px;color:#0a2126;opacity:0.6;">Type</td>
                  <td style="padding:4px 0;">${escapeHtml(TYPE_LABELS[ticket.type] || ticket.type || '—')}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#0a2126;opacity:0.6;">Priorité</td>
                  <td style="padding:4px 0;">${escapeHtml(PRIORITY_LABELS[ticket.priority] || ticket.priority || '—')}</td>
                </tr>
                ${
                  ticket.page_url
                    ? `<tr>
                        <td style="padding:4px 0;color:#0a2126;opacity:0.6;">Page concernée</td>
                        <td style="padding:4px 0;"><a href="${escapeHtml(ticket.page_url)}" style="color:#f85126;text-decoration:none;">${escapeHtml(ticket.page_url)}</a></td>
                      </tr>`
                    : ''
                }
                <tr>
                  <td style="padding:4px 0;color:#0a2126;opacity:0.6;">Statut</td>
                  <td style="padding:4px 0;"><span style="display:inline-block;padding:2px 10px;border-radius:999px;background:#22c55e;color:#ffffff;font-size:11px;font-weight:600;">Clôturé</span></td>
                </tr>
              </table>

              ${
                ticket.description
                  ? `<div style="margin-top:14px;padding-top:14px;border-top:1px solid rgba(10,33,38,0.08);font-size:13px;line-height:1.6;color:#0a2126;opacity:0.8;white-space:pre-wrap;">${escapeHtml(ticket.description)}</div>`
                  : ''
              }
            </td></tr>
          </table>
        </td></tr>

        <tr><td style="padding:24px 32px 8px 32px;">
          <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;">
            Si <strong>le problème persiste</strong> ou si vous constatez à nouveau le souci :
          </p>
          <ul style="margin:0 0 16px 0;padding-left:20px;font-size:14px;line-height:1.7;">
            <li>Merci d'<strong>ouvrir un nouveau ticket</strong> via votre formulaire habituel.</li>
            <li>Vous pouvez également nous contacter directement au
              <a href="tel:+33278770774" style="color:#f85126;font-weight:600;text-decoration:none;">02 78 77 07 74</a>.
            </li>
          </ul>
        </td></tr>

        <tr><td style="padding:8px 32px 28px 32px;">
          <p style="margin:0 0 4px 0;font-size:14px;line-height:1.6;color:#0a2126;opacity:0.85;">
            Merci pour votre confiance,
          </p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#0a2126;font-weight:600;">
            L'équipe Pump up
          </p>
        </td></tr>

        <tr><td style="background:#0a2126;color:#ffffff;padding:18px 32px;font-size:11px;line-height:1.6;opacity:0.85;">
          Pump up · Service maintenance — <a href="tel:+33278770774" style="color:#ffffff;text-decoration:underline;">02 78 77 07 74</a>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body></html>`;

  return { subject, body };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const { ticket_id, patch, access_token } = await req.json();
    if (!ticket_id || !patch) return Response.json({ error: 'Champs manquants' }, { status: 400 });

    const ticket = await base44.asServiceRole.entities.Ticket.get(ticket_id);
    if (!ticket) return Response.json({ error: 'Ticket introuvable' }, { status: 404 });

    // Only authenticated agency users may modify a ticket.
    let caller;
    try {
      caller = await resolveTicketCaller(base44, { ticket, access_token });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 403 });
    }
    if (caller.kind !== 'agency') {
      return Response.json({ error: 'Action réservée à l\'équipe' }, { status: 403 });
    }
    const actor_name = caller.author_name;
    const actor_email = caller.author_email;
    const actor_type = caller.author_type;

    const updates = { ...patch };

    // Garde-fou : impossible de passer en "attente validation" ou "validé"
    // sans avoir renseigné la durée d'intervention.
    if (
      (patch.status === 'waiting_validation' || patch.status === 'validated') &&
      patch.status !== ticket.status
    ) {
      const nextDuration =
        patch.intervention_duration_minutes !== undefined
          ? patch.intervention_duration_minutes
          : ticket.intervention_duration_minutes;
      if (!nextDuration || Number(nextDuration) <= 0) {
        return Response.json(
          {
            error:
              "Veuillez renseigner la durée d'intervention (en minutes) avant de clôturer ce ticket.",
            code: 'duration_required',
          },
          { status: 400 }
        );
      }
    }

    const justValidated =
      patch.status === 'validated' && ticket.status !== 'validated';
    const justWaitingValidation =
      patch.status === 'waiting_validation' && ticket.status !== 'waiting_validation';
    if (justValidated && !ticket.validated_at) {
      updates.validated_at = new Date().toISOString();
    }
    const updated = await base44.asServiceRole.entities.Ticket.update(ticket_id, updates);

    // Log
    const logs = [];
    if (patch.status && patch.status !== ticket.status) {
      logs.push({
        kind: 'status_change',
        content: `Statut → ${STATUS_LABELS[patch.status] || patch.status}`,
      });
    }
    if (patch.assignee_email !== undefined && patch.assignee_email !== ticket.assignee_email) {
      logs.push({
        kind: 'assignment',
        content: patch.assignee_name
          ? `Assigné à ${patch.assignee_name}`
          : 'Ticket désassigné',
      });
    }
    for (const log of logs) {
      await base44.asServiceRole.entities.TicketMessage.create({
        ticket_id,
        site_id: ticket.site_id,
        author_name: actor_name || 'Système',
        author_email: actor_email || null,
        author_type: actor_type,
        kind: log.kind,
        content: log.content,
      });
    }

    let email_sent_to = null;
    const site = updated.site_id
      ? await base44.asServiceRole.entities.Site.get(updated.site_id).catch(() => null)
      : null;

    // E-mail to the requester when the dev team asks for validation.
    if (justWaitingValidation && updated.requester_email) {
      const { subject, body } = buildWaitingValidationEmail({ ticket: updated, site });
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          from_name: 'Pump up Maintenance',
          to: updated.requester_email,
          subject,
          body,
        });
        email_sent_to = updated.requester_email;
      } catch (e) {
        console.error('Waiting validation email error:', e?.message || e);
      }
    }

    // Closure e-mail to the requester when ticket is validated.
    if (justValidated && updated.requester_email) {
      const { subject, body } = buildClosedEmail({ ticket: updated, site });
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          from_name: 'Pump up Maintenance',
          to: updated.requester_email,
          subject,
          body,
        });
        email_sent_to = updated.requester_email;
      } catch (e) {
        console.error('Closure email error:', e?.message || e);
      }
    }

    return Response.json({ success: true, ticket: updated, email_sent_to });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});