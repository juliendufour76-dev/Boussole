// Shared constants and utilities for the recettage (UAT) module.
export const RECETTE_TYPES = [
  { value: 'anomaly', label: 'Anomalie (bug)', icon: '🐞' },
  { value: 'remark', label: 'Remarque ergonomique', icon: '💡' },
  { value: 'missing', label: 'Manque fonctionnel', icon: '🧩' },
  { value: 'ok', label: 'OK — validé', icon: '✅' },
];

export const RECETTE_STATUSES = [
  { value: 'todo', label: 'À traiter', color: '#94a3b8' },
  { value: 'in_progress', label: 'En cours', color: '#f85126' },
  { value: 'fixed', label: 'Corrigé — à revalider', color: '#eab308' },
  { value: 'validated', label: 'Validé', color: '#22c55e' },
];

export const RECETTE_ENVIRONMENTS = [
  { value: 'preprod', label: 'Préproduction' },
  { value: 'production', label: 'Production' },
];

export function recetteTypeMeta(value) {
  return RECETTE_TYPES.find((t) => t.value === value) || RECETTE_TYPES[0];
}

export function recetteStatusMeta(value) {
  return RECETTE_STATUSES.find((s) => s.value === value) || RECETTE_STATUSES[0];
}

export function recetteEnvironmentLabel(value) {
  const env = RECETTE_ENVIRONMENTS.find((e) => e.value === value);
  return env ? env.label : value || '';
}