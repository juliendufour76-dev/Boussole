// Updates a ticket's status / assignee / priority / due_date and logs a system message.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const STATUS_LABELS = {
  todo: 'À faire',
  in_progress: 'En cours',
  waiting_validation: 'En attente validation client',
  validated: 'Validé · archivé',
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const { ticket_id, patch, actor_name, actor_email, actor_type = 'agency' } = await req.json();
    if (!ticket_id || !patch) return Response.json({ error: 'Champs manquants' }, { status: 400 });

    const ticket = await base44.asServiceRole.entities.Ticket.get(ticket_id);
    if (!ticket) return Response.json({ error: 'Ticket introuvable' }, { status: 404 });

    const updates = { ...patch };
    if (patch.status === 'validated' && !ticket.validated_at) {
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

    return Response.json({ success: true, ticket: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});