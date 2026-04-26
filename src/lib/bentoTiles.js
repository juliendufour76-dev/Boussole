// Helpers to manage the bento tiles (system + custom) as a single ordered list.

export const SYSTEM_TILE_DEFS = {
  progress: {
    id: 'sys_progress',
    type: 'progress',
    label: 'Avancement',
    icon: 'TrendingUp',
    width: 2,
    system: true,
    order: 0,
  },
  key_dates: {
    id: 'sys_key_dates',
    type: 'key_dates',
    label: 'Dates clés',
    icon: 'CalendarRange',
    width: 1,
    system: true,
    order: 1,
  },
  documents: {
    id: 'sys_documents',
    type: 'documents',
    label: 'Administratif',
    icon: 'FileText',
    width: 1,
    system: true,
    variant: 'accent',
    order: 2,
  },
  resources: {
    id: 'sys_resources',
    type: 'resources',
    label: 'Ressources',
    icon: 'BookOpen',
    width: 1,
    system: true,
    order: 3,
  },
  faq: {
    id: 'sys_faq',
    type: 'faq',
    label: 'FAQ',
    icon: 'HelpCircle',
    width: 1,
    system: true,
    order: 4,
  },
};

export const SYSTEM_TYPES = ['progress', 'key_dates', 'documents', 'resources', 'faq'];

// Ensures every system tile is present in the project's custom_tiles.
// Returns a sorted, normalized list (system tiles seeded if missing).
export function getOrderedTiles(project) {
  const existing = Array.isArray(project?.custom_tiles) ? project.custom_tiles : [];
  const byType = new Map();
  existing.forEach((t) => {
    if (t.system && t.type) byType.set(t.type, t);
  });

  const result = [...existing];
  Object.values(SYSTEM_TILE_DEFS).forEach((def) => {
    if (!byType.has(def.type)) {
      result.push({ ...def });
    }
  });

  // Sort by order, fallback by id stability
  result.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  return result.map((t, i) => ({ ...t, order: i }));
}

// Re-index orders after a reorder/insert/delete
export function reindex(tiles) {
  return tiles.map((t, i) => ({ ...t, order: i }));
}