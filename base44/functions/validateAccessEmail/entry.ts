// Validates a client email and sends the project access link(s) by email.
// The access_token is NEVER returned in the HTTP response — only delivered to
// the verified email address. Team members are redirected to Google login.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { buildOrigin } from '../../shared/maintenanceAuth.ts';

const TEAM_ROLES = ['admin', 'manager', 'developpeur', 'traffic_manager'];

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const rawEmail = String(body?.email || '').trim().toLowerCase();

    if (!rawEmail) {
      return Response.json(
        { authorized: false, reason: 'missing_email' },
        { status: 400 }
      );
    }

    const sr = base44.asServiceRole;

    // 1. Find all projects where email matches: created_by, members[].email,
    //    or task assignee_email
    const allProjects = await sr.entities.Project.list('-updated_date', 500);
    const projectsByEmail = allProjects.filter((p) => {
      if ((p.created_by || '').toLowerCase() === rawEmail) return true;
      const members = Array.isArray(p.members) ? p.members : [];
      return members.some((m) => (m.email || '').toLowerCase() === rawEmail);
    });

    // 2. Is the address a registered team user?
    let registeredUser = null;
    try {
      const users = await sr.entities.User.filter({ email: rawEmail }, '-created_date', 1);
      registeredUser = (users && users[0]) || null;
    } catch (_e) {
      registeredUser = null;
    }
    const isTeamUser =
      !!registeredUser && TEAM_ROLES.includes(String(registeredUser.role || '').toLowerCase());

    // 3. Tasks assignee match (covers people assigned but not added as members)
    let projectsFromTasks = [];
    if (projectsByEmail.length === 0) {
      const tasks = await sr.entities.Task.filter({ assignee_email: rawEmail }, '-updated_date', 200);
      const taskProjectIds = [...new Set(tasks.map((t) => t.project_id).filter(Boolean))];
      projectsFromTasks = allProjects.filter((p) => taskProjectIds.includes(p.id));
    }

    const merged = [
      ...projectsByEmail,
      ...projectsFromTasks.filter((p) => !projectsByEmail.some((q) => q.id === p.id)),
    ];

    const authorized = isTeamUser || merged.length > 0;

    if (!authorized) {
      return Response.json({ authorized: false, reason: 'not_found' });
    }

    // Team members authenticate via Google — no token is disclosed.
    if (isTeamUser) {
      return Response.json({ authorized: true, is_registered_user: true });
    }

    // Clients: deliver the access link(s) by email only.
    let accessibleProjects = merged;
    if (registeredUser) {
      accessibleProjects = allProjects.filter((p) => {
        if ((p.created_by || '').toLowerCase() === rawEmail) return true;
        const members = Array.isArray(p.members) ? p.members : [];
        return members.some((m) => (m.email || '').toLowerCase() === rawEmail);
      });
    }

    const origin = buildOrigin(req);
    const links = accessibleProjects
      .filter((p) => p.access_token)
      .map(
        (p) =>
          `<li style="margin:6px 0;"><a href="${origin}/portail/${p.access_token}" style="display:inline-block;background:#f85126;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:500;">${escapeHtml(p.name || 'Projet')}</a></li>`
      )
      .join('');

    if (links) {
      const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;color:#0a2126;">
          <div style="background:#efe8e0;padding:24px;border-radius:16px;">
            <div style="font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#f85126;margin-bottom:8px;">UpSite</div>
            <h1 style="font-size:20px;margin:0 0 12px;">Vos accès projets</h1>
            <p style="font-size:14px;opacity:0.7;margin:0 0 16px;line-height:1.6;">Cliquez sur un projet ci-dessous pour accéder à votre espace. Ce lien est personnel, ne le transférez pas.</p>
            <ul style="list-style:none;margin:0 0 16px;padding:0;">${links}</ul>
            <p style="font-size:12px;opacity:0.5;margin:0;">— L'équipe UpSite</p>
          </div>
        </div>`;
      try {
        await sr.integrations.Core.SendEmail({
          to: rawEmail,
          subject: 'Vos accès UpSite',
          body: html,
          from_name: 'UpSite',
        });
      } catch (e) {
        console.error('Access email failed:', e?.message);
      }
    }

    return Response.json({ authorized: true, email_sent: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});