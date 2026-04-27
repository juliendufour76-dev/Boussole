// Admin-only: finds a Slack channel by ID and lists channels where bot is member.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { channel_id } = await req.json().catch(() => ({}));
    const { accessToken } = await base44.asServiceRole.connectors.getConnection('slackbot');

    // Try direct info on the requested channel
    let info = null;
    if (channel_id) {
      const r = await fetch(
        `https://slack.com/api/conversations.info?channel=${encodeURIComponent(channel_id)}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      info = await r.json();
    }

    // List ALL channels including private, find member channels
    const r2 = await fetch(
      'https://slack.com/api/conversations.list?types=public_channel,private_channel&limit=1000',
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const data = await r2.json();
    const memberChannels = (data.channels || [])
      .filter((c) => c.is_member)
      .map((c) => ({ id: c.id, name: c.name, is_private: c.is_private }));

    return Response.json({
      requested_channel_info: info,
      bot_member_of: memberChannels,
    });
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});