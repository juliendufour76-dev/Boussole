// Permissions for the no-auth client portal.
// Two layers:
// 1) Master admin password ("asana") — bootstrap admin session, persisted in sessionStorage.
// 2) Per-project member roles (read / edit / admin) — stored on the project entity (members[]).

const ADMIN_PASSWORD = 'asana';
const ADMIN_KEY = 'portal_admin_unlocked';

export function isAdminUnlocked() {
  try {
    return sessionStorage.getItem(ADMIN_KEY) === '1';
  } catch {
    return false;
  }
}

export function unlockAdmin(password) {
  if (password === ADMIN_PASSWORD) {
    sessionStorage.setItem(ADMIN_KEY, '1');
    return true;
  }
  return false;
}

export function lockAdmin() {
  sessionStorage.removeItem(ADMIN_KEY);
}

// --- Project member roles ---

export const ROLES = {
  read: { label: 'Lecture', description: 'Consulte uniquement.' },
  edit: { label: 'Édition', description: 'Valide et modifie ses tâches assignées, commente.' },
  admin: { label: 'Admin', description: 'Tous les droits : tâches, projet, thème, tuiles, permissions.' },
};

export function getMemberRole(project, identity) {
  if (!project?.members || !identity?.email) return null;
  const email = identity.email.trim().toLowerCase();
  const m = project.members.find((m) => (m.email || '').trim().toLowerCase() === email);
  return m?.role || null;
}

// Effective admin: master password OR project-level admin role
export function isProjectAdmin(project, identity, masterUnlocked) {
  if (masterUnlocked) return true;
  return getMemberRole(project, identity) === 'admin';
}

// Pour un utilisateur authentifié avec rôle "client" :
// - lecture seule par défaut
// - droits de modification (toggle/édition) si l'e-mail est listé comme membre
//   du projet avec rôle "edit" ou "admin".
// Les rôles équipe (admin/developpeur) sont gérés en amont (isTeamAdmin dans ClientPortal).
export function canClientEditProject(project, identity) {
  const role = getMemberRole(project, identity);
  return role === 'edit' || role === 'admin';
}

export function isTaskAssignee(task, identity) {
  if (!task || !identity?.email) return false;
  return (
    !!task.assignee_email &&
    task.assignee_email.trim().toLowerCase() === identity.email.trim().toLowerCase()
  );
}

export function canToggleTask(task, identity, isAdmin, project) {
  if (isAdmin) return true;
  const role = getMemberRole(project, identity);
  if (role === 'read') return false;
  // edit role can toggle assigned tasks; default behavior
  return isTaskAssignee(task, identity);
}