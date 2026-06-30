// Endpoint d'upload de pièces jointes appelé par l'extension Chrome.
// Authentifie via x-api-key et délègue à l'intégration UploadFile.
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
    if (!users[0]) {
      return Response.json({ error: 'Clé API invalide' }, { status: 401, headers: corsHeaders() });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!file) {
      return Response.json({ error: 'Fichier manquant' }, { status: 400, headers: corsHeaders() });
    }
    const result = await base44.asServiceRole.integrations.Core.UploadFile({ file });
    return Response.json(result, { headers: corsHeaders() });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500, headers: corsHeaders() });
  }
});