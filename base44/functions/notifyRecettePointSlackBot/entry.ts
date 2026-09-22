// Posts a Slack Bot notification when a recettage (UAT) point is created.
// One message per point, in a format distinct from the classic tickets.
// Called from createRecettePoint. Best-effort.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

const TYPE_LABELS = {
  anomaly: 'Anomalie (bug)',
  remark: 'Remarque ergonomique',
  missing: 'Manque fonctionnel',
  ok: 'OK — validé',
};
const PRIORITY_LABELS = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' };
const PRIORITY_EMOJI = { low: '🟢', medium: '🟡', high: '🔴' };
const ENV_LABELS = { recettage: 'Recettage', preprod: 'Préproduction', production: 'Production' };

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const {
      point_number,
      title,
      type,
      priority,
      environment,
      browser,
      device,
      page_url,
      site_name,
      site_url,
      requester_name,
      assignee_name,
      assignee_slack_id,
      attachments = [],
      point_url,
    } = await req.json();

    const settingsList = await base44.asServiceRole.entities.MaintenanceSettings.list();
    const settings = settingsList[0];
    const channel = settings?.slack_recette_channel_id || settings?.slack_bot_channel_id;
    if (!channel) {
      return Response.json({ skipped: true, reason: 'no_channel' });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('slackbot');
    const username = settings?.slack_bot_username || 'Pump up Maintenance';
    const iconEmoji = settings?.slack_bot_icon_emoji || ':wrench:';

    const mention = assignee_slack_id ? ` <@${assignee_slack_id}>` : '';
    const lines = [
      `🧪 *Point de recettage #${point_number || ''}* — ${title}${mention}`,
      `*Site :* ${site_name || ''}${site_url ? ` (<${site_url}|ouvrir>)` : ''}`,
      `*Type :* ${TYPE_LABELS[type] || type}  •  *Priorité :* ${PRIORITY_EMOJI[priority] || ''} ${PRIORITY_LABELS[priority] || priority}`,
    ];
    const envBits = [];
    if (environment) envBits.push(ENV_LABELS[environment] || environment);
    if (browser || device) envBits.push([browser, device].filter(Boolean).join(' / '));
    if (envBits.length) lines.push(`*Environnement :* ${envBits.join('  •  ')}`);
    if (page_url) lines.push(`*Page :* ${page_url}`);
    if (assignee_name) lines.push(`*Dev assigné :* ${assignee_name}`);
    if (requester_name) lines.push(`*Émetteur :* ${requester_name}`);
    if (attachments.length) {
      lines.push(`📷 ${attachments.length} capture(s) — <${attachments[0].url}|voir>`);
    }
    if (point_url) lines.push(`🔗 <${point_url}|Ouvrir le point de recettage>`);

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
    console.error('notifyRecettePointSlackBot error:', error.message);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
}