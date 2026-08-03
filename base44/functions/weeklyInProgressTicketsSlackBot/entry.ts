// Scheduled (weekly) — posts a summary of tickets currently in progress ("en cours").
// Admin-only invocation when called manually.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { buildAndPostWeeklyReport } from '../../shared/weeklyTicketReport.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // If invoked manually (not by scheduler), restrict to admins.
    let isScheduled = false;
    try {
      const body = await req.clone().json().catch(() => ({}));
      isScheduled = !!body?.automation;
    } catch { /* ignore */ }

    if (!isScheduled) {
      const user = await base44.auth.me().catch(() => null);
      if (!user || user.role !== 'admin') {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const settingsList = await base44.asServiceRole.entities.MaintenanceSettings.list();
    const settings = settingsList[0];

    const result = await buildAndPostWeeklyReport(base44, settings, {
      status: 'in_progress',
      titleLabel: 'en cours',
      emptyLabel: 'Aucun ticket en cours cette semaine.',
      dateField: null,
      windowDays: null,
    });
    return Response.json(result);
  } catch (error) {
    console.error('weeklyInProgressTicketsSlackBot error:', error.message);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});