// Extrait les informations d'une fiche client depuis un fichier uploadé
// (docx, txt, csv, pdf, gdoc exporté…) via un LLM léger.
// Renvoie un objet Client prêt à être pré-rempli dans le formulaire.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const TEAM_ROLES = ['admin', 'manager', 'traffic_manager', 'developpeur'];

const CLIENT_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Nom de l\'entreprise / du client' },
    contact_name: { type: 'string', description: 'Nom du contact principal' },
    contact_email: { type: 'string', description: 'E-mail du contact principal' },
    notes: {
      type: 'string',
      description: 'Synthèse en quelques phrases du contexte client, secteur, besoins, infos utiles trouvées dans le document.',
    },
    detected_competencies: {
      type: 'array',
      description: 'Compétences identifiées comme pertinentes pour ce client',
      items: { type: 'string', enum: ['SEO', 'SEA', 'Data'] },
    },
    confidence: {
      type: 'string',
      enum: ['low', 'medium', 'high'],
      description: 'Niveau de confiance global sur l\'extraction',
    },
  },
  required: ['name'],
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || !TEAM_ROLES.includes(user.role)) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { file_url } = await req.json();
    if (!file_url) {
      return Response.json({ error: 'file_url manquant' }, { status: 400 });
    }

    const prompt = `Tu es un assistant qui extrait les informations d'une fiche client à partir d'un document.
Le document peut être un brief, un compte-rendu, un email, un export Google Doc, un CSV, etc.

Extrais UNIQUEMENT les informations présentes dans le document. Ne devine pas. Si une information est absente, laisse le champ vide.

Pour 'detected_competencies', identifie parmi [SEO, SEA, Data] celles qui sont mentionnées ou clairement pertinentes pour ce client.

Pour 'notes', fais une synthèse concise (3-6 phrases max) du contexte client : secteur d'activité, taille, besoins exprimés, points d'attention.

Sois factuel et concis.`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      file_urls: [file_url],
      response_json_schema: CLIENT_SCHEMA,
      // gpt_5_mini = modèle le moins cher supportant les fichiers
      model: 'gpt_5_mini',
    });

    return Response.json({ success: true, data: result });
  } catch (error) {
    console.error('extractClientFromDocument error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});