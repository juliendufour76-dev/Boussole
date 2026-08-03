// Shared logic for weekly Slack bot ticket reports.
// Used by weeklyTicketsSummarySlackBot (validated/terminated) and the
// "en cours" / "à faire" variants. Keeps message formatting consistent.

export type ReportKind = {
  status: string;                 // Ticket.status to filter on
  titleLabel: string;             // "terminé(s)" | "en cours" | "à faire"
  emptyLabel: string;             // message when no tickets match
  dateField?: string | null;      // field used for the 7-day window (e.g. validated_at); null = no window
  windowDays?: number | null;      // how many days back to include; null = all
};

export async function buildAndPostWeeklyReport(base44, settings, kind: ReportKind) {
  const channel = settings?.slack_bot_channel_id;
  if (!channel) {
    return { skipped: true, reason: 'no_channel' };
  }

  // Fetch tickets matching the status.
  const tickets = await base44.asServiceRole.entities.Ticket.filter(
    { status: kind.status },
    '-created_date',
    500
  );

  // Optional time window (e.g. last 7 days for validated tickets).
  let reportTickets = tickets;
  if (kind.dateField && kind.windowDays) {
    const sinceMs = Date.now() - kind.windowDays * 24 * 60 * 60 * 1000;
    reportTickets = tickets.filter((t) => {
      const v = t?.[kind.dateField];
      const ts = v ? new Date(v).getTime() : 0;
      return ts >= sinceMs;
    });
  }

  // Load sites for names.
  const siteIds = [...new Set(reportTickets.map((t) => t.site_id).filter(Boolean))];
  const siteMap: Record<string, any> = {};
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
  if (reportTickets.length === 0) {
    text = `📊 *Résumé hebdo Maintenance* — ${kind.emptyLabel}`;
  } else {
    // Group by site.
    const bySite: Record<string, any[]> = {};
    for (const t of reportTickets) {
      const key = t.site_id || 'inconnu';
      if (!bySite[key]) bySite[key] = [];
      bySite[key].push(t);
    }
    const windowSuffix = kind.dateField && kind.windowDays
      ? ' sur les 7 derniers jours'
      : '';
    const lines = [
      `📊 *Résumé hebdo Maintenance* — *${reportTickets.length} ticket${reportTickets.length > 1 ? 's' : ''} ${kind.titleLabel}*${windowSuffix} :`,
      '',
    ];
    for (const [siteId, siteTickets] of Object.entries(bySite)) {
      const site = siteMap[siteId];
      lines.push(`*${site?.name || 'Site inconnu'}* (${siteTickets.length})`);
      for (const t of siteTickets) {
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
    return { success: false, error: data.error };
  }
  return { success: true, count: reportTickets.length, ts: data.ts };
}