// Helpers for the client portal (no-auth access via token)

import { base44 } from '@/api/base44Client';

// Normalise un domaine saisi par l'utilisateur :
// "https://Www.PumpUp.fr/" -> "pumpup.fr"
export function normalizeDomain(input = '') {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '');
}

export function getProjectTokenFromUrl() {
  // 1) Chemin /portail/:token (nouvelle forme — chaque projet a sa propre URL)
  const path = window.location.pathname || '';
  const match = path.match(/^\/portail\/([^/]+)\/?$/);
  if (match && match[1]) return normalizeDomain(decodeURIComponent(match[1]));

  // 2) Rétrocompat — ?token= ou ?domain=
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('token') || params.get('domain');
  return raw ? normalizeDomain(raw) : null;
}

// URL canonique d'un projet (utilisée pour les liens et les e-mails)
export function getProjectPortalPath(token) {
  if (!token) return '/portail';
  return `/portail/${encodeURIComponent(normalizeDomain(token))}`;
}

export async function loadProjectByToken(token) {
  if (!token) return null;
  const normalized = normalizeDomain(token);
  const projects = await base44.entities.Project.filter({ access_token: normalized });
  return projects[0] || null;
}

export function getClientIdentity() {
  // Lightweight identity stored in localStorage for the no-auth client portal
  try {
    const raw = localStorage.getItem('client_identity');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setClientIdentity(identity) {
  localStorage.setItem('client_identity', JSON.stringify(identity));
}

export function formatDateRange(start, end) {
  if (!start && !end) return '';
  const opts = { day: 'numeric', month: 'short' };
  if (start && end) {
    return `${new Date(start).toLocaleDateString('fr-FR', opts)} → ${new Date(end).toLocaleDateString('fr-FR', opts)}`;
  }
  return new Date(end || start).toLocaleDateString('fr-FR', opts);
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}