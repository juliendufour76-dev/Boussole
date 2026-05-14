// Taxonomie des services Powertrafic / UpSite.
// Source unique de vérité pour les couleurs et libellés utilisés
// dans les fiches client, les produits et tous les composants associés.

export const SERVICE_TAGS = {
  SEO: {
    label: 'SEO',
    bg: '#DBEAFE', // bleu clair
    fg: '#1E40AF',
    ring: '#93C5FD',
  },
  Data: {
    label: 'Data',
    bg: '#EDE9FE', // violet
    fg: '#6D28D9',
    ring: '#C4B5FD',
  },
  SEA: {
    label: 'SEA',
    bg: '#FFEDD5', // orange
    fg: '#C2410C',
    ring: '#FDBA74',
  },
  Dev: {
    label: 'Dev',
    bg: '#1E3A8A', // bleu foncé
    fg: '#FFFFFF',
    ring: '#3B82F6',
  },
};

export const SERVICE_TAG_KEYS = Object.keys(SERVICE_TAGS);

export const getServiceTagStyle = (key) => SERVICE_TAGS[key] || null;