// Admin-only: simple test post without custom username/icon
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { channel, withCustomIdentity } = await req.json();
    const { accessToken } = await base44.asServiceRole.connectors.getConnection('slackbot');

    const body = { channel, text: '🧪 Test depuis Boussole — connexion OK' };
    if (withCustomIdentity) {
      body.username = 'Pump_bot';
      body.icon_emoji = ':wrench:';
    }

    const res = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return Response.json(data);
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});