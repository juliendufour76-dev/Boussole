// Returns the list of users who can be assigned to a maintenance ticket:
// admins + 'developpeur' role users. Used in the ticket detail drawer assignee picker.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const all = await base44.asServiceRole.entities.User.list('-created_date', 500);
    const assignable = all
      .filter((u) => u.role === 'admin' || u.role === 'developpeur')
      .map((u) => ({
        email: u.email,
        full_name: u.full_name || u.email,
        role: u.role,
      }));

    return Response.json({ users: assignable });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});