// Admin-only: lists Slack channels the bot has access to.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('slackbot');

    const res = await fetch(
      'https://slack.com/api/conversations.list?types=public_channel,private_channel&limit=200',
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const data = await res.json();
    if (!data.ok) {
      return Response.json({ success: false, error: data.error });
    }
    const channels = (data.channels || []).map((c) => ({
      id: c.id,
      name: c.name,
      is_private: c.is_private,
      is_member: c.is_member,
    }));
    return Response.json({ success: true, channels });
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});