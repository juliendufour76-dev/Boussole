import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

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

    // Service role: read across the workspace
    const sr = base44.asServiceRole;

    // 1. Find all projects where email matches: created_by, members[].email,
    //    or task assignee_email
    const allProjects = await sr.entities.Project.list('-updated_date', 500);
    const projectsByEmail = allProjects.filter((p) => {
      if ((p.created_by || '').toLowerCase() === rawEmail) return true;
      const members = Array.isArray(p.members) ? p.members : [];
      return members.some((m) => (m.email || '').toLowerCase() === rawEmail);
    });

    // 2. Also check if user is a Base44 registered user (admin / team)
    let isRegisteredUser = false;
    try {
      const users = await sr.entities.User.filter({ email: rawEmail }, '-created_date', 1);
      isRegisteredUser = (users || []).length > 0;
    } catch (_e) {
      isRegisteredUser = false;
    }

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

    // Authorized if:
    // - registered Base44 user (sees all their projects), OR
    // - email tied to at least one project (member or task assignee)
    const authorized = isRegisteredUser || merged.length > 0;

    if (!authorized) {
      return Response.json({
        authorized: false,
        reason: 'not_found',
      });
    }

    // For registered users, return all projects they have access to
    // (created_by or member of)
    let accessibleProjects = merged;
    if (isRegisteredUser) {
      accessibleProjects = allProjects.filter((p) => {
        if ((p.created_by || '').toLowerCase() === rawEmail) return true;
        const members = Array.isArray(p.members) ? p.members : [];
        return members.some((m) => (m.email || '').toLowerCase() === rawEmail);
      });
    }

    // Pick a display name from the first project's member entry if available
    let displayName = '';
    for (const p of accessibleProjects) {
      const m = (p.members || []).find(
        (x) => (x.email || '').toLowerCase() === rawEmail
      );
      if (m?.name) {
        displayName = m.name;
        break;
      }
    }

    return Response.json({
      authorized: true,
      is_registered_user: isRegisteredUser,
      display_name: displayName,
      projects: accessibleProjects.map((p) => ({
        id: p.id,
        name: p.name,
        client_name: p.client_name,
        access_token: p.access_token,
        status: p.status,
      })),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});