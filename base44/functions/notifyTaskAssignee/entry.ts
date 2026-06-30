import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const STATUS_LABELS = {
  todo: 'À faire',
  in_progress: 'En cours',
  blocked: 'Bloquée',
  done: 'Terminée',
};

const PRIORITY_LABELS = {
  low: 'Basse',
  medium: 'Moyenne',
  high: 'Haute',
};

const PRIORITY_COLORS = {
  low: '#7C9885',
  medium: '#D4A574',
  high: '#C97D60',
};

const REASON_INTRO = {
  created: { subject: 'vous a été assignée', headline: 'Une nouvelle tâche vous a été assignée' },
  assigned: { subject: 'vous a été assignée', headline: 'Une tâche vous a été assignée' },
  due_date_changed: { subject: 'a changé d\'échéance', headline: 'L\'échéance d\'une tâche a été modifiée' },
  updated: { subject: 'a été mise à jour', headline: 'Une tâche a été mise à jour' },
};

function formatDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildPortalUrl(project, taskId, req) {
  const token = project?.access_token;
  if (!token) return null;
  // Use the request's origin to build a portal URL that works on the deployed app.
  let origin = '';
  try {
    origin = new URL(req.url).origin;
  } catch {
    origin = '';
  }
  const taskQuery = taskId ? `?task=${encodeURIComponent(taskId)}` : '';
  return `${origin}/portail/${encodeURIComponent(token)}${taskQuery}`;
}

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

    const intro = REASON_INTRO[reason] || REASON_INTRO.updated;
    const dueLabel = formatDate(task.due_date) || 'Non définie';
    const startLabel = formatDate(task.start_date);
    const statusLabel = STATUS_LABELS[task.status] || task.status;
    const priorityLabel = PRIORITY_LABELS[task.priority] || task.priority || '—';
    const priorityColor = PRIORITY_COLORS[task.priority] || '#7C9885';
    const portalUrl = buildPortalUrl(project, task.id, req);
    const projectName = project?.name || 'Votre projet';
    const accentColor = project?.color || '#A8B5A0';

    const subject = `[${projectName}] ${intro.headline.replace('Une ', '').replace('L\'', '')} — ${task.title}`;

    // Plain text fallback
    const textBody = `Bonjour ${task.assignee_name || ''},

${intro.headline} sur le projet « ${projectName} ».

Tâche : ${task.title}
Statut : ${statusLabel}
Priorité : ${priorityLabel}
${startLabel ? `Début : ${startLabel}\n` : ''}Échéance : ${dueLabel}
${task.section ? `Section : ${task.section}\n` : ''}${task.description ? `\nDescription :\n${task.description}\n` : ''}
${actor_name ? `Action effectuée par : ${actor_name}\n` : ''}
${portalUrl ? `Accéder à la tâche : ${portalUrl}\n` : ''}
— Notification automatique`;

    // HTML body
    const htmlBody = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#F8F5EF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#1F1B17;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8F5EF;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E7E2D9;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px 0;">
              <div style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${accentColor};vertical-align:middle;margin-right:8px;"></div>
              <span style="font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#807870;vertical-align:middle;">${escapeHtml(projectName)}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 28px 4px;">
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:500;line-height:1.3;color:#1F1B17;">${escapeHtml(intro.headline)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 28px 20px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:#5C5852;">
                Bonjour${task.assignee_name ? ' ' + escapeHtml(task.assignee_name.split(' ')[0]) : ''}, la tâche ci-dessous ${escapeHtml(intro.subject)} sur le projet « <strong style="color:#1F1B17;">${escapeHtml(projectName)}</strong> »${actor_name ? ' par <strong style="color:#1F1B17;">' + escapeHtml(actor_name) + '</strong>' : ''}.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FAF7F1;border:1px solid #ECE6DB;border-radius:12px;">
                <tr>
                  <td style="padding:20px 22px 16px;">
                    <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#807870;margin-bottom:6px;">Tâche</div>
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.35;color:#1F1B17;font-weight:500;">${escapeHtml(task.title)}</div>
                    ${task.section ? `<div style="margin-top:6px;font-size:12px;color:#807870;">Section&nbsp;: ${escapeHtml(task.section)}</div>` : ''}
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 22px 18px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td width="50%" style="padding:10px 12px;background:#FFFFFF;border:1px solid #ECE6DB;border-radius:8px;">
                          <div style="font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#807870;">Échéance</div>
                          <div style="font-size:14px;font-weight:600;color:#1F1B17;margin-top:4px;">${escapeHtml(dueLabel)}</div>
                        </td>
                        <td width="8"></td>
                        <td width="50%" style="padding:10px 12px;background:#FFFFFF;border:1px solid #ECE6DB;border-radius:8px;">
                          <div style="font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#807870;">Statut</div>
                          <div style="font-size:14px;font-weight:600;color:#1F1B17;margin-top:4px;">${escapeHtml(statusLabel)}</div>
                        </td>
                      </tr>
                      <tr><td colspan="3" height="8"></td></tr>
                      <tr>
                        <td width="50%" style="padding:10px 12px;background:#FFFFFF;border:1px solid #ECE6DB;border-radius:8px;">
                          <div style="font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#807870;">Priorité</div>
                          <div style="font-size:14px;font-weight:600;margin-top:4px;">
                            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${priorityColor};margin-right:6px;vertical-align:middle;"></span>
                            <span style="vertical-align:middle;color:#1F1B17;">${escapeHtml(priorityLabel)}</span>
                          </div>
                        </td>
                        <td width="8"></td>
                        <td width="50%" style="padding:10px 12px;background:#FFFFFF;border:1px solid #ECE6DB;border-radius:8px;">
                          <div style="font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#807870;">Début</div>
                          <div style="font-size:14px;font-weight:600;color:#1F1B17;margin-top:4px;">${escapeHtml(startLabel || '—')}</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                ${task.description ? `
                <tr>
                  <td style="padding:0 22px 20px;">
                    <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#807870;margin-bottom:8px;">Description</div>
                    <div style="font-size:14px;line-height:1.6;color:#3A352F;white-space:pre-wrap;">${escapeHtml(task.description)}</div>
                  </td>
                </tr>` : ''}
              </table>
            </td>
          </tr>
          ${portalUrl ? `
          <tr>
            <td align="center" style="padding:24px 28px 8px;">
              <a href="${portalUrl}" style="display:inline-block;background:#1F1B17;color:#F8F5EF;text-decoration:none;font-size:14px;font-weight:500;padding:12px 28px;border-radius:999px;">Accéder à la tâche &nbsp;→</a>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 28px 24px;">
              <a href="${portalUrl}" style="font-size:12px;color:#807870;text-decoration:underline;">Ouvrir le portail projet</a>
            </td>
          </tr>` : ''}
          <tr>
            <td style="padding:18px 28px 24px;border-top:1px solid #ECE6DB;background:#FAF7F1;">
              <div style="font-size:11px;color:#A09890;line-height:1.6;">
                Vous recevez cet e-mail parce que vous êtes responsable de cette tâche sur le portail « ${escapeHtml(projectName)} ».<br/>
                Notification automatique — merci de ne pas répondre directement à cet e-mail.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const fromName = project?.notification_email
      ? `${projectName}`
      : projectName;

    await base44.asServiceRole.integrations.Core.SendEmail({
      from_name: fromName,
      to: task.assignee_email,
      subject,
      body: htmlBody,
    });

    return Response.json({
      success: true,
      sent_to: task.assignee_email,
      subject,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});