// Returns the HTML preview of the "ticket closed" email sent to the requester
// when a ticket status is set to "validated". Used by the Settings page.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const TYPE_LABELS = { bug: '🐛 Bug', evolution: '✨ Évolution', info: 'ℹ️ Information', other: '📌 Autre' };
const PRIORITY_LABELS = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' };

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

        <!-- Header -->
        <tr><td style="background:#0a2126;padding:28px 32px;color:#ffffff;">
          <div style="font-size:11px;letter-spacing:0.15em;text-transform:uppercase;opacity:0.6;margin-bottom:6px;">Pump up · Maintenance</div>
          <div style="font-size:22px;font-weight:600;line-height:1.3;">Votre ticket a été traité ✅</div>
        </td></tr>

        <!-- Greeting -->
        <tr><td style="padding:28px 32px 8px 32px;">
          <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;">Bonjour ${escapeHtml(ticket.requester_name || '')},</p>
          <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;">
            Votre demande de maintenance a été <strong>traitée et clôturée</strong> par notre équipe le <strong>${escapeHtml(validatedStr)}</strong>.
            Vous trouverez ci-dessous le récapitulatif du ticket.
          </p>
        </td></tr>

        <!-- Ticket recap -->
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

        <!-- Next steps -->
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

        <!-- Closing -->
        <tr><td style="padding:8px 32px 28px 32px;">
          <p style="margin:0 0 4px 0;font-size:14px;line-height:1.6;color:#0a2126;opacity:0.85;">
            Merci pour votre confiance,
          </p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#0a2126;font-weight:600;">
            L'équipe Pump up
          </p>
        </td></tr>

        <!-- Footer -->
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
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { ticket_id } = await req.json();

    let ticket;
    let site = null;

    if (ticket_id) {
      ticket = await base44.asServiceRole.entities.Ticket.get(ticket_id);
      if (ticket?.site_id) {
        site = await base44.asServiceRole.entities.Site.get(ticket.site_id).catch(() => null);
      }
    } else {
      // Fallback: build a sample ticket for preview when no ticket is provided.
      ticket = {
        ticket_number: 42,
        title: 'Exemple — Erreur 500 sur la page contact',
        description:
          "Lorsque je clique sur le bouton « Envoyer » du formulaire de contact, j'obtiens une erreur 500. Cela bloque les visiteurs.",
        type: 'bug',
        priority: 'high',
        page_url: 'https://exemple.fr/contact',
        requester_name: 'Marie Dupont',
        requester_email: 'marie@exemple.fr',
        validated_at: new Date().toISOString(),
      };
      site = { name: 'exemple.fr' };
    }

    const { subject, body } = buildClosedEmail({ ticket, site });
    return Response.json({
      success: true,
      subject,
      html: body,
      to: ticket.requester_email || null,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});