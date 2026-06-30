// Endpoint appelé par l'extension Chrome Gmail.
// Reçoit l'email ouvert dans Gmail + l'API key utilisateur,
// retourne les sites candidats (matchés par domaine de l'expéditeur)
// + une suggestion de ticket (titre, type, priorité) via InvokeLLM.
import { createClient } from 'npm:@base44/sdk@0.8.31';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-api-key',
  };
}

function extractDomain(email) {
  if (!email) return '';
  const s = String(email).trim().toLowerCase();
  const at = s.lastIndexOf('@');
  if (at === -1) return '';
  return s.slice(at + 1).replace(/^www\./, '');
}

function hostFromUrl(value) {
  if (!value) return '';
  let s = String(value).trim().toLowerCase();
  if (!/^https?:\/\//.test(s)) s = 'https://' + s;
  try {
    return new URL(s).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function domainsMatch(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  return a.endsWith('.' + b) || b.endsWith('.' + a);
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
    // Auth via API key personnelle
    const users = await base44.asServiceRole.entities.User.filter({ extension_api_key: apiKey });
    const user = users[0];
    if (!user) {
      return Response.json({ error: 'Clé API invalide' }, { status: 401, headers: corsHeaders() });
    }

    const body = await req.json();
    const {
      from_email = '',
      from_name = '',
      subject = '',
      body_text = '',
    } = body || {};

    // 1) Match par domaine de l'expéditeur contre Site.url puis Site.client_email
    const senderDomain = extractDomain(from_email);
    let siteMatches = [];
    if (senderDomain) {
      const sites = await base44.asServiceRole.entities.Site.list();
      siteMatches = sites.filter((s) => {
        const urlHost = hostFromUrl(s.url);
        const clientDomain = extractDomain(s.client_email);
        return domainsMatch(senderDomain, urlHost) || domainsMatch(senderDomain, clientDomain);
      });
    }

    // 2) Suggestion ticket via IA
    let suggestion = {
      title: subject || 'Demande sans objet',
      type: 'bug',
      priority: 'medium',
      description: body_text || '',
    };
    try {
      const aiResult = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt:
          'Tu analyses un e-mail reçu par une agence web pour créer un ticket de maintenance. ' +
          'Génère un titre court et factuel (max 80 caractères), choisis un type parmi ' +
          '"bug" / "evolution" / "info" / "other", et une priorité parmi "low" / "medium" / "high" ' +
          '(high seulement si urgence/blocage explicite).\n\n' +
          'Objet: ' + subject + '\n\n' +
          'Corps:\n' + (body_text || '').slice(0, 4000),
        response_json_schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            type: { type: 'string', enum: ['bug', 'evolution', 'info', 'other'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          },
          required: ['title', 'type', 'priority'],
        },
      });
      if (aiResult?.title) suggestion.title = aiResult.title;
      if (aiResult?.type) suggestion.type = aiResult.type;
      if (aiResult?.priority) suggestion.priority = aiResult.priority;
    } catch (e) {
      console.error('AI suggestion failed:', e?.message);
    }

    return Response.json(
      {
        success: true,
        user: { email: user.email, full_name: user.full_name },
        sender_domain: senderDomain,
        site_matches: siteMatches.map((s) => ({
          id: s.id,
          name: s.name,
          url: s.url,
          client_email: s.client_email,
        })),
        suggested_ticket: {
          ...suggestion,
          page_url: '',
          requester_name: from_name || from_email,
          requester_email: from_email,
        },
      },
      { headers: corsHeaders() }
    );
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500, headers: corsHeaders() });
  }
});