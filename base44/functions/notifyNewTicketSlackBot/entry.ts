// Posts a Slack Bot notification when a new client ticket is created via the dedicated form.
// Called from createMaintenanceTicket. Best-effort.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const TYPE_LABELS = { bug: 'Bug', evolution: 'Évolution', info: 'Info', other: 'Autre' };
const PRIORITY_LABELS = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' };
const PRIORITY_EMOJI = { low: '🟢', medium: '🟡', high: '🔴' };

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const {
      ticket_id,
      ticket_number,
      title,
      type,
      priority,
      site_name,
      site_url,
      requester_name,
      requester_email,
      page_url,
      portal_url,
      agency_owner_slack_id,
      assignee_name,
      assignee_email,
    } = await req.json();

    const settingsList = await base44.asServiceRole.entities.MaintenanceSettings.list();
    const settings = settingsList[0];
    const channel = settings?.slack_bot_channel_id;
    if (!channel) {
      return Response.json({ skipped: true, reason: 'no_channel' });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('slackbot');
    const username = settings?.slack_bot_username || 'Pump up Maintenance';
    const iconEmoji = settings?.slack_bot_icon_emoji || ':wrench:';

    const mention = agency_owner_slack_id ? ` <@${agency_owner_slack_id}>` : '';
    const assigneeLabel = assignee_name || assignee_email || '';
    const lines = [
      `🚨 *Nouveau ticket #${ticket_number || ''}* — ${title}${mention}`,
      `*Site :* ${site_name || ''}${site_url ? ` (<${site_url}|ouvrir>)` : ''}`,
      `*Type :* ${TYPE_LABELS[type] || type}  •  *Priorité :* ${PRIORITY_EMOJI[priority] || ''} ${PRIORITY_LABELS[priority] || priority}`,
    ];
    if (assigneeLabel) lines.push(`*Technicien assigné :* ${assigneeLabel}`);
    lines.push(`*Émetteur :* ${requester_name || requester_email}`);
    if (page_url) lines.push(`*Page :* ${page_url}`);
    if (portal_url) lines.push(`🔗 <${portal_url}|Voir le ticket>`);

    const res = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({
        channel,
        text: lines.join('\n'),
        username,
        icon_emoji: iconEmoji,
        unfurl_links: false,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      console.error('Slack postMessage failed:', data.error);
      return Response.json({ success: false, error: data.error });
    }
    return Response.json({ success: true, ts: data.ts });
  } catch (error) {
    console.error('notifyNewTicketSlackBot error:', error.message);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});