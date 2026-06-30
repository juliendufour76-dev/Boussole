// Endpoint appelé par l'extension Chrome pour créer un ticket validé par l'utilisateur.
// Authentifie via x-api-key personnel, puis délègue à createMaintenanceTicket.
import { createClient } from 'npm:@base44/sdk@0.8.31';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-api-key',
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders() });
  }
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders() });
  }
  try {
    const apiKey = req.headers.get('x-api-key');
    if (!apiKey) {
      return Response.json({ error: 'Clé API manquante' }, { status: 401, headers: corsHeaders() });
    }
    const base44 = createClient({
      appId: Deno.env.get('BASE44_APP_ID'),
      requiresAuth: false,
    });
    const users = await base44.asServiceRole.entities.User.filter({ extension_api_key: apiKey });
    const user = users[0];
    if (!user) {
      return Response.json({ error: 'Clé API invalide' }, { status: 401, headers: corsHeaders() });
    }

    const body = await req.json();
    const {
      site_id,
      title,
      description,
      type = 'bug',
      priority = 'medium',
      page_url,
      requester_name,
      requester_email,
      attachments = [],
    } = body || {};

    if (!site_id || !title || !requester_email) {
      return Response.json(
        { error: 'Champs manquants (site_id, title, requester_email requis)' },
        { status: 400, headers: corsHeaders() }
      );
    }

    // Assignation au user authentifié (le dev qui utilise l'extension)
    const result = await base44.asServiceRole.functions.invoke('createMaintenanceTicket', {
      site_id,
      title,
      description,
      type,
      priority,
      page_url,
      requester_name,
      requester_email,
      attachments,
      assignee_email: user.email,
      assignee_name: user.full_name || user.email,
    });

    return Response.json(result?.data || result, { headers: corsHeaders() });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500, headers: corsHeaders() });
  }
});