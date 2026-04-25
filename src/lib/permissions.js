// Permissions for the no-auth client portal.
// Admin mode is unlocked with the shared password ("asana") via the Permissions tab.
// It is persisted in sessionStorage so it lasts only for the session.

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

// Is the current visitor allowed to fully edit this task?
// - Admins: yes
// - Otherwise: only the assignee can toggle "done" / comment / attach. Edits handled separately.
export function isTaskAssignee(task, identity) {
  if (!task || !identity?.email) return false;
  return (
    !!task.assignee_email &&
    task.assignee_email.trim().toLowerCase() === identity.email.trim().toLowerCase()
  );
}

export function canToggleTask(task, identity, isAdmin) {
  return isAdmin || isTaskAssignee(task, identity);
}