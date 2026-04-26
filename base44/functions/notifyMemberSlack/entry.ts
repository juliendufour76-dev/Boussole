import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Posts a Slack message to a member's incoming webhook when a task event happens.
// Payload: { task_id, reason: 'assigned' | 'due_date_changed' | 'updated' | 'completed', actor_name }
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { task_id, reason = 'updated', actor_name = 'Quelqu\'un' } = await req.json();
    if (!task_id) {
      return Response.json({ error: 'Missing task_id' }, { status: 400 });
    }

    const task = await base44.asServiceRole.entities.Task.get(task_id);
    if (!task) {
      return Response.json({ error: 'Task not found' }, { status: 404 });
    }
    if (!task.assignee_email) {
      return Response.json({ skipped: 'no_assignee' });
    }

    const project = await base44.asServiceRole.entities.Project.get(task.project_id);
    if (!project) {
      return Response.json({ error: 'Project not found' }, { status: 404 });
    }

    const member = (project.members || []).find(
      (m) => (m.email || '').toLowerCase() === task.assignee_email.toLowerCase()
    );
    if (!member?.slack_webhook_url) {
      return Response.json({ skipped: 'no_slack_webhook' });
    }

    const reasonText = {
      assigned: '👤 Tu viens d\'être assigné à une tâche',
      due_date_changed: '📅 Une échéance a changé',
      updated: '✏️ Une tâche a été mise à jour',
      completed: '✅ Une tâche a été marquée terminée',
    }[reason] || '🔔 Mise à jour de tâche';

    const lines = [
      `*${reasonText}*`,
      `> *${task.title}*`,
      `_Projet : ${project.name}_`,
    ];
    if (task.due_date) lines.push(`📅 Échéance : ${task.due_date}`);
    lines.push(`_par ${actor_name}_`);

    const slackResp = await fetch(member.slack_webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: lines.join('\n') }),
    });

    if (!slackResp.ok) {
      const err = await slackResp.text();
      return Response.json({ error: 'Slack webhook failed', details: err }, { status: 502 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});