// Scheduled (weekly) — posts a summary of tickets completed (validated) in the last 7 days.
// Admin-only invocation when called manually.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // If invoked manually (not by scheduler), restrict to admins.
    let isScheduled = false;
    try {
      const body = await req.clone().json().catch(() => ({}));
      isScheduled = !!body?.automation;
    } catch { /* ignore */ }

    if (!isScheduled) {
      const user = await base44.auth.me().catch(() => null);
      if (!user || user.role !== 'admin') {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const settingsList = await base44.asServiceRole.entities.MaintenanceSettings.list();
    const settings = settingsList[0];
    const channel = settings?.slack_bot_channel_id;
    if (!channel) {
      return Response.json({ skipped: true, reason: 'no_channel' });
    }

    // Tickets with status validated and validated_at within the last 7 days.
    const sinceMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const validated = await base44.asServiceRole.entities.Ticket.filter(
      { status: 'validated' },
      '-validated_at',
      500
    );
    const recent = validated.filter((t) => {
      const ts = t.validated_at ? new Date(t.validated_at).getTime() : 0;
      return ts >= sinceMs;
    });

    // Load sites for names.
    const siteIds = [...new Set(recent.map((t) => t.site_id).filter(Boolean))];
    const siteMap = {};
    await Promise.all(
      siteIds.map(async (id) => {
        try {
          const s = await base44.asServiceRole.entities.Site.get(id);
          if (s) siteMap[id] = s;
        } catch { /* ignore */ }
      })
    );

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('slackbot');
    const username = settings?.slack_bot_username || 'Pump up Maintenance';
    const iconEmoji = settings?.slack_bot_icon_emoji || ':wrench:';

    let text;
    if (recent.length === 0) {
      text = `📊 *Résumé hebdo Maintenance* — Aucun ticket terminé cette semaine.`;
    } else {
      // Group by site
      const bySite = {};
      for (const t of recent) {
        const key = t.site_id || 'inconnu';
        if (!bySite[key]) bySite[key] = [];
        bySite[key].push(t);
      }
      const lines = [
        `📊 *Résumé hebdo Maintenance* — *${recent.length} ticket${recent.length > 1 ? 's' : ''} terminé${recent.length > 1 ? 's' : ''}* sur les 7 derniers jours :`,
        '',
      ];
      for (const [siteId, tickets] of Object.entries(bySite)) {
        const site = siteMap[siteId];
        lines.push(`*${site?.name || 'Site inconnu'}* (${tickets.length})`);
        for (const t of tickets) {
          lines.push(`  • #${t.ticket_number || '—'} — ${t.title}`);
        }
        lines.push('');
      }
      text = lines.join('\n').trim();
    }

    const res = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({
        channel,
        text,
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
    return Response.json({ success: true, count: recent.length, ts: data.ts });
  } catch (error) {
    console.error('weeklyTicketsSummarySlackBot error:', error.message);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});