// Shared constants and utilities for the Maintenance tool.

export const TICKET_STATUSES = [
  { value: 'todo', label: 'À faire', short: 'TO DO', color: '#94a3b8' },
  { value: 'in_progress', label: 'En cours', short: 'En cours', color: '#f85126' },
  { value: 'waiting_validation', label: 'En attente validation', short: 'À valider', color: '#eab308' },
  { value: 'validated', label: 'Validé · archivé', short: 'Validé', color: '#22c55e' },
];

export const TICKET_TYPES = [
  { value: 'bug', label: 'Bug', icon: '🐛' },
  { value: 'evolution', label: 'Évolution', icon: '✨' },
  { value: 'info', label: 'Information', icon: 'ℹ️' },
  { value: 'other', label: 'Autre', icon: '📌' },
];

export const TICKET_PRIORITIES = [
  { value: 'low', label: 'Faible', color: '#22c55e' },
  { value: 'medium', label: 'Moyenne', color: '#eab308' },
  { value: 'high', label: 'Élevée', color: '#ef4444' },
];

export function statusMeta(value) {
  return TICKET_STATUSES.find((s) => s.value === value) || TICKET_STATUSES[0];
}
export function typeMeta(value) {
  return TICKET_TYPES.find((t) => t.value === value) || TICKET_TYPES[0];
}
export function priorityMeta(value) {
  return TICKET_PRIORITIES.find((p) => p.value === value) || TICKET_PRIORITIES[1];
}

export function generateAccessToken() {
  return (
    'site-' +
    Math.random().toString(36).slice(2, 8) +
    Math.random().toString(36).slice(2, 6)
  );
}

export function getMaintenanceClientIdentity() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('boussole_maintenance_identity');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setMaintenanceClientIdentity(identity) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('boussole_maintenance_identity', JSON.stringify(identity));
}