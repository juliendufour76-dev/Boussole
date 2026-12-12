import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';

const UPCORE_URL = 'https://core-pump-flow.base44.app/functions/receiveDevTicket';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { ticket_id } = await req.json().catch(() => ({}));
    if (!ticket_id) return Response.json({ error: 'ticket_id is required' }, { status: 400 });

    const ticket = await base44.asServiceRole.entities.Ticket.get(ticket_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!ticket) return Response.json({ error: 'Ticket not found' }, { status: 404 });

    const site = ticket.site_id
      ? await base44.asServiceRole.entities.Site.get(ticket.site_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)))
      : null;

    const res = await fetch(UPCORE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': secrets.get('UPCORE_WEBHOOK_SECRET'),
      },
      body: JSON.stringify({
        ticket_id: ticket.id,
        title: ticket.title || '',
        description: ticket.description || '',
        client_name: site?.client_name || site?.name || '',
      }),
      signal: AbortSignal.timeout(15000),
    });

    const text = await res.text();
    if (!res.ok) {
      console.error('UpCore a répondu', res.status, text);
      return Response.json({ error: `UpCore ${res.status}`, details: text }, { status: 502 });
    }
    return Response.json({ ok: true, status: res.status });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}