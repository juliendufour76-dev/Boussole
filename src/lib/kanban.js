// Configuration et utilitaires Kanban pour les projets web.

export const DEFAULT_KANBAN_COLUMNS = [
  { id: 'backlog', label: 'Backlog', order: 0 },
  { id: 'todo', label: 'À faire', order: 1 },
  { id: 'in_creation', label: 'En cours de création', order: 2 },
  { id: 'in_validation', label: 'En validation', order: 3 },
  { id: 'online', label: 'En ligne', order: 4 },
  { id: 'done', label: 'Terminé', order: 5 },
];

export const COMPETENCIES = ['SEO', 'SEA', 'Data'];

export function getProjectColumns(project) {
  const cols = Array.isArray(project?.kanban_columns) && project.kanban_columns.length > 0
    ? project.kanban_columns
    : DEFAULT_KANBAN_COLUMNS;
  return [...cols].sort((a, b) => (a.order || 0) - (b.order || 0));
}

// Si la tâche n'a pas de kanban_column_id, on dérive depuis 'status' pour rétrocompat.
export function getTaskColumnId(task, columns) {
  if (task.kanban_column_id) {
    const exists = columns.some((c) => c.id === task.kanban_column_id);
    if (exists) return task.kanban_column_id;
  }
  // Heuristique : map status → première colonne correspondante
  if (task.status === 'done') {
    return columns.find((c) => /termin|done|finish/i.test(c.label))?.id || columns[columns.length - 1]?.id;
  }
  if (task.status === 'in_progress') {
    return columns.find((c) => /cours|progress|creation|cr\u00e9ation/i.test(c.label))?.id || columns[1]?.id || columns[0]?.id;
  }
  return columns[0]?.id;
}

// Génère un id stable pour une nouvelle colonne
export function generateColumnId() {
  return `col_${Math.random().toString(36).slice(2, 9)}`;
}