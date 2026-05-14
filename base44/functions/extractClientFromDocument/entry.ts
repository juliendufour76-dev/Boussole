// Extrait une fiche client complète depuis un fichier uploadé
// (docx, txt, csv, pdf, gdoc exporté, kick-off…) via un LLM léger.
// Renvoie un objet Client prêt à être pré-rempli dans le formulaire.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const TEAM_ROLES = ['admin', 'manager', 'traffic_manager', 'developpeur'];

// Schéma aligné sur l'entité Client. Tous les champs sont optionnels.
const CLIENT_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    notes: { type: 'string', description: 'Synthèse concise (3-6 phrases) du contexte' },

    contact_name: { type: 'string' },
    contact_email: { type: 'string' },
    contact_role: { type: 'string' },
    contact_2_name: { type: 'string' },
    contact_2_email: { type: 'string' },
    contact_2_role: { type: 'string' },
    kickoff_date: { type: 'string', description: 'Format YYYY-MM-DD si possible' },
    consultant_seo: { type: 'string' },
    consultant_sea: { type: 'string' },

    main_website: { type: 'string' },
    other_websites: { type: 'array', items: { type: 'string' } },
    business_type: { type: 'string', enum: ['lead_gen', 'e_commerce', 'mixed', 'other'] },
    company_history: { type: 'string' },

    objective_global: { type: 'string' },
    objective_digital: { type: 'string' },
    objective_launch: { type: 'string' },
    objective_diversification: { type: 'string' },
    positioning: { type: 'string' },
    target_audience: { type: 'string' },
    geographic_targeting: { type: 'string' },
    competitors: { type: 'string' },
    value_propositions: { type: 'string' },

    sea: {
      type: 'object',
      properties: {
        managed_by: { type: 'string' },
        budget: { type: 'string' },
        previous_results: { type: 'string' },
        strategic_keywords: { type: 'string' },
        launch_budgets: { type: 'string' },
        campaign_types: { type: 'string' },
        landing_pages: { type: 'string' },
        geo_zone: { type: 'string' },
        target_audiences: { type: 'string' },
        excluded_audiences: { type: 'string' },
        key_messages: { type: 'string' },
      },
    },

    seo: {
      type: 'object',
      properties: {
        managed_by: { type: 'string' },
        budget: { type: 'string' },
        previous_results: { type: 'string' },
        target_queries: { type: 'string' },
        strategic_pages: { type: 'string' },
        content_strategy: { type: 'string' },
        netlinking_budget: { type: 'string' },
        tech_contact: { type: 'string' },
      },
    },

    other_channels: {
      type: 'object',
      properties: {
        managed_by: { type: 'string' },
        budget: { type: 'string' },
        previous_results: { type: 'string' },
        notes: { type: 'string' },
      },
    },

    platform: {
      type: 'object',
      properties: {
        cms: { type: 'string' },
        maintenance: { type: 'string' },
        monthly_sessions: { type: 'string' },
        monthly_conversions: { type: 'string' },
        conversion_rate: { type: 'string' },
        annual_revenue_n1: { type: 'string' },
        digital_revenue_share: { type: 'string' },
        recurrence_rate: { type: 'string' },
      },
    },

    traffic_breakdown: {
      type: 'object',
      properties: {
        seo_pct: { type: 'string' },
        email_pct: { type: 'string' },
        social_pct: { type: 'string' },
        ads_pct: { type: 'string' },
      },
    },

    analytics_config: {
      type: 'object',
      properties: {
        gtm: { type: 'string' },
        ga_audience_script: { type: 'string' },
        conversion_funnel: { type: 'string' },
        ecommerce_tracking: { type: 'string' },
        cookie_solution: { type: 'string' },
      },
    },

    mission_quantitative_goal: { type: 'string' },
    mission_qualitative_goal: { type: 'string' },
    mission_other_goals: { type: 'string' },
    agency_expectations: { type: 'string' },

    detected_competencies: {
      type: 'array',
      items: { type: 'string', enum: ['SEO', 'SEA', 'Data'] },
    },
    confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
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

    const prompt = `Tu es un assistant qui extrait une fiche client à partir d'un document (brief, kick-off, compte-rendu, email, CSV, etc.).

CONSIGNES IMPÉRATIVES :
1. Extrais UNIQUEMENT les informations PRÉSENTES dans le document. Ne devine JAMAIS.
2. Si une information est absente ou vide dans le document, NE renseigne PAS le champ correspondant (laisse-le absent).
3. Pour 'notes', fais une synthèse concise (3-6 phrases) du contexte client : secteur, taille, besoins, points d'attention.
4. Pour 'detected_competencies', identifie parmi [SEO, SEA, Data] celles qui sont clairement mentionnées comme pertinentes pour ce client.
5. Pour 'kickoff_date', convertis en format YYYY-MM-DD si possible.
6. Pour 'business_type' : 'lead_gen' si génération de contacts, 'e_commerce' si vente en ligne, 'mixed' si les deux, 'other' sinon.
7. Pour les champs SEA/SEO/autres canaux, conserve les valeurs telles quelles (chiffres avec unités, descriptions).

Sois factuel, concis, n'invente rien.`;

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