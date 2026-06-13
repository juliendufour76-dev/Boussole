import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

/**
 * Analyse un texte libre (cahier des charges, brief, liste de tâches…) et
 * éventuellement des fichiers joints (PDF, images, docs) pour proposer une
 * configuration automatique du projet :
 *   - description / dates
 *   - tâches (avec section, priorité, responsable, dates)
 *   - tuiles bento additionnelles (notes, liens)
 *   - membres du projet
 *   - dates clés
 *   - ressources
 *   - FAQ
 *
 * NOTE: cette fonction NE PERSISTE RIEN. Elle retourne simplement le plan
 * proposé. C'est le frontend qui demande confirmation à l'utilisateur puis
 * crée les entités.
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { text = '', file_urls = [], project = null } = body;

    if (!text.trim() && (!file_urls || file_urls.length === 0)) {
      return Response.json({ error: 'Texte ou fichiers requis' }, { status: 400 });
    }

    const today = new Date().toISOString().slice(0, 10);
    const projectContext = project
      ? `\n\nProjet existant :
- Nom : ${project.name || ''}
- Client : ${project.client_name || ''}
- Description actuelle : ${project.description || '(vide)'}
- Date lancement : ${project.start_date || '(non définie)'}
- Date livraison : ${project.delivery_date || '(non définie)'}`
      : '\n\n(Nouveau projet à créer)';

    const prompt = `Tu es un assistant chef de projet web/digital. Analyse les informations fournies (texte et/ou fichiers) et génère une configuration de projet structurée en français.

Date du jour : ${today}.${projectContext}

Informations fournies par l'utilisateur :
"""
${text || '(aucun texte — uniquement des pièces jointes)'}
"""

Règles :
- Identifie les tâches concrètes (verbe d'action). Regroupe-les par section logique (ex: "Phase 1 — Cadrage", "Design", "Développement", "Recette", "Mise en ligne").
- Pour chaque tâche, déduis si possible : un responsable (nom OU email), une priorité (low/medium/high), et des dates relatives (start_date, due_date au format YYYY-MM-DD) si elles sont mentionnées.
- Identifie les membres du projet mentionnés (avec leur email si présent, et leur rôle parmi read/edit/admin — par défaut "edit").
- Identifie les dates clés / jalons importants (différents des tâches : kickoff, livraison, mise en ligne, présentation client, etc.).
- Identifie les ressources utiles mentionnées (liens Figma, Notion, Drive, GitHub…).
- Identifie les questions/réponses (FAQ) si présentes.
- Propose des tuiles personnalisées (notes ou liens) pour les informations qui méritent d'être mises en avant sur le tableau de bord.
- Si une description de projet plus claire peut être déduite, propose-la.
- Reste FACTUEL : n'invente pas d'informations qui ne sont pas dans la source.
- Si une catégorie est vide, retourne un tableau vide.`;

    const schema = {
      type: 'object',
      properties: {
        summary: {
          type: 'string',
          description: 'Résumé en 1-2 phrases de ce qui a été détecté',
        },
        project_updates: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            client_name: { type: 'string' },
            description: { type: 'string' },
            start_date: { type: 'string', description: 'YYYY-MM-DD' },
            delivery_date: { type: 'string', description: 'YYYY-MM-DD' },
          },
        },
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              section: { type: 'string' },
              priority: { type: 'string', enum: ['low', 'medium', 'high'] },
              status: { type: 'string', enum: ['todo', 'in_progress', 'blocked', 'done'] },
              start_date: { type: 'string' },
              due_date: { type: 'string' },
              assignee_name: { type: 'string' },
              assignee_email: { type: 'string' },
            },
            required: ['title'],
          },
        },
        members: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              email: { type: 'string' },
              name: { type: 'string' },
              role: { type: 'string', enum: ['read', 'edit', 'admin'] },
            },
            required: ['email'],
          },
        },
        key_dates: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              date: { type: 'string', description: 'YYYY-MM-DD' },
              type: { type: 'string', enum: ['launch', 'milestone', 'delivery', 'review'] },
            },
            required: ['label', 'date'],
          },
        },
        resources: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              url: { type: 'string' },
              type: { type: 'string', enum: ['link', 'drive', 'guide', 'file', 'video'] },
            },
            required: ['title'],
          },
        },
        faqs: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              answer: { type: 'string' },
            },
            required: ['question', 'answer'],
          },
        },
        custom_tiles: {
          type: 'array',
          description: 'Tuiles bento additionnelles (notes ou liens) à mettre en avant',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['note', 'link'] },
              label: { type: 'string' },
              content: { type: 'string', description: 'Contenu markdown pour type=note' },
              url: { type: 'string', description: 'Pour type=link' },
              icon: { type: 'string', description: 'Nom Lucide icon (ex: Link, FileText, Lightbulb)' },
              width: { type: 'number', enum: [1, 2] },
            },
            required: ['type', 'label'],
          },
        },
      },
    };

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      file_urls: file_urls.length > 0 ? file_urls : undefined,
      response_json_schema: schema,
      model: 'claude_sonnet_4_6',
    });

    // Certains modèles encapsulent la réponse dans { response: {...} }.
    // On déballe pour exposer un plan plat au frontend.
    const plan = result?.response && typeof result.response === 'object'
      ? result.response
      : result;

    return Response.json({ success: true, plan });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});