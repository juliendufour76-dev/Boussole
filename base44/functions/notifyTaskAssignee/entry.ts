import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const { task_id, reason, actor_name } = await req.json();
    if (!task_id) {
      return Response.json({ error: 'task_id requis' }, { status: 400 });
    }

    const task = await base44.asServiceRole.entities.Task.get(task_id);
    if (!task) return Response.json({ error: 'Tâche introuvable' }, { status: 404 });
    if (!task.assignee_email) {
      return Response.json({ skipped: true, reason: 'Pas d\'email responsable' });
    }
    if (!task.notify_assignee) {
      return Response.json({ skipped: true, reason: 'Notifications désactivées sur la tâche' });
    }

    const project = await base44.asServiceRole.entities.Project.get(task.project_id);
    const due = task.due_date
      ? new Date(task.due_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
      : 'non définie';

    const reasonLabel = {
      created: 'vous a été assignée',
      assigned: 'vous a été assignée',
      due_date_changed: 'a été mise à jour (échéance)',
      updated: 'a été mise à jour',
    }[reason] || 'a été mise à jour';

    const subject = `📌 Tâche « ${task.title} » ${reasonLabel}`;
    const body = `Bonjour ${task.assignee_name || ''},

La tâche "${task.title}" ${reasonLabel} sur le projet "${project?.name || ''}".

▸ Échéance : ${due}
▸ Statut : ${task.status}
${task.description ? `\n${task.description}\n` : ''}
${actor_name ? `Action effectuée par : ${actor_name}` : ''}

Vous pouvez la consulter dans votre espace projet.

— Notification automatique`;

    await base44.asServiceRole.integrations.Core.SendEmail({
      to: task.assignee_email,
      subject,
      body,
    });

    return Response.json({ success: true, sent_to: task.assignee_email });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});