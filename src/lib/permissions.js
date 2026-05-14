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

export function isTaskCreator(task, identity) {
  if (!task || !identity?.email) return false;
  const email = identity.email.trim().toLowerCase();
  return (
    (task.creator_email || '').trim().toLowerCase() === email ||
    (task.created_by || '').trim().toLowerCase() === email
  );
}

export function canToggleTask(task, identity, isAdmin, project) {
  if (isAdmin) return true;
  const role = getMemberRole(project, identity);
  if (role === 'read') return false;
  // edit role can toggle assigned tasks; default behavior
  return isTaskAssignee(task, identity);
}

// --- Rôles applicatifs (équipe) ---
// admin & manager = full power sur les projets web
// traffic_manager = peut voir tous les projets, créer/éditer/supprimer SES propres tâches
// developpeur = accès Boussole + Maintenance
// client = portail client

export const TEAM_ROLES = ['admin', 'manager', 'developpeur', 'traffic_manager'];
export const PROJECT_MANAGER_ROLES = ['admin', 'manager'];

export function isProjectManager(user) {
  return !!user && PROJECT_MANAGER_ROLES.includes(user.role);
}

export function isTrafficManager(user) {
  return user?.role === 'traffic_manager';
}

// Peut éditer / supprimer la tâche dans un contexte "Projets Web" (équipe)
// - admin/manager : oui sur toutes les tâches
// - traffic_manager : uniquement les tâches qu'il a créées
// - autres rôles équipe : non
export function canEditTaskAsTeam(task, user) {
  if (!user) return false;
  if (isProjectManager(user)) return true;
  if (isTrafficManager(user)) {
    return isTaskCreator(task, { email: user.email });
  }
  return false;
}

// Peut déplacer la tâche (drag & drop Kanban)
// - admin/manager : oui
// - traffic_manager : oui (toutes les tâches, conformément à la spec)
// - client : non
export function canMoveTaskAsTeam(user) {
  if (!user) return false;
  return isProjectManager(user) || isTrafficManager(user);
}

// Peut commenter la tâche
// - tous les rôles équipe : oui
// - client : oui (par défaut)
export function canCommentTask(user) {
  if (!user) return false;
  return TEAM_ROLES.includes(user.role) || user.role === 'client';
}