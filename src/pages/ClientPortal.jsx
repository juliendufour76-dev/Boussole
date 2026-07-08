import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, LogOut } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { getProjectTokenFromUrl, loadProjectByToken, getClientIdentity } from '@/lib/clientPortal';
import { isAdminUnlocked, lockAdmin, isProjectAdmin, canClientEditProject } from '@/lib/permissions';
import { useAuth } from '@/lib/AuthContext';

const TEAM_ROLES = ['admin', 'manager', 'developpeur', 'traffic_manager'];
import { useToast } from '@/components/ui/use-toast';

import TaskList from '@/components/portal/TaskList';
import TaskDetailDrawer from '@/components/portal/TaskDetailDrawer';
import TaskFilters from '@/components/portal/TaskFilters';
import ChatPanel from '@/components/portal/ChatPanel';
import PermissionsPanel from '@/components/portal/PermissionsPanel';
import BentoSidebar from '@/components/portal/BentoSidebar';
import ThemeEditor from '@/components/portal/ThemeEditor';
import ThemeApplier from '@/components/portal/ThemeApplier';
import ProjectViewSwitcher from '@/components/portal/ProjectViewSwitcher';
import ShareProjectButton from '@/components/portal/ShareProjectButton';
import KanbanBoard from '@/components/kanban/KanbanBoard';
import GanttView from '@/components/portal/GanttView';
import { ProgressContent } from '@/components/portal/SystemTileContent';
import { getOrderedTiles } from '@/lib/bentoTiles';
import { isProjectManager, isTrafficManager, canEditTaskAsTeam, canMoveTaskAsTeam, isTaskCreator } from '@/lib/permissions';

export default function ClientPortal() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [resources, setResources] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assigneeFilter, setAssigneeFilter] = useState(null);
  const [masterUnlocked, setMasterUnlocked] = useState(() => isAdminUnlocked());
  const [showPermissions, setShowPermissions] = useState(false);
  const [view, setView] = useState('list'); // 'list' | 'kanban' | 'gantt'
  const [competencyTab, setCompetencyTab] = useState('ALL'); // 'ALL' | 'SEO' | 'SEA' | 'Data'

  const { user: authUser, isAuthenticated } = useAuth();
  // Membre équipe authentifié (admin / developpeur / traffic_manager) → mode admin sur tous les projets
  const isTeamAdmin = isAuthenticated && !!authUser && TEAM_ROLES.includes(authUser.role);
  // Client authentifié via Base44 (rôle "client") → on prend son identité depuis l'auth
  const isAuthenticatedClient = isAuthenticated && authUser?.role === 'client';
  const identity = (isTeamAdmin || isAuthenticatedClient)
    ? { name: authUser.full_name || authUser.email, email: authUser.email }
    : getClientIdentity();
  // Droits d'édition pour un client authentifié = membre du projet avec rôle edit/admin
  const clientCanEdit = isAuthenticatedClient && canClientEditProject(project, identity);
  const isAdmin = isTeamAdmin || isProjectAdmin(project, identity, masterUnlocked) || clientCanEdit;

  useEffect(() => {
    const init = async () => {
      const token = getProjectTokenFromUrl();
      if (!token) return navigate('/');
      const proj = await loadProjectByToken(token);
      if (!proj) return navigate('/');
      setProject(proj);
      const [t, d, r, f] = await Promise.all([
        base44.entities.Task.filter({ project_id: proj.id }, 'order', 200),
        base44.entities.Document.filter({ project_id: proj.id }, '-issue_date'),
        base44.entities.Resource.filter({ project_id: proj.id }, 'order'),
        base44.entities.FAQ.filter({ project_id: proj.id }, 'order'),
      ]);
      setTasks(t);
      setDocuments(d);
      setResources(r);
      setFaqs(f);
      setLoading(false);

      // Auto-open task from ?task= URL param (used by email links)
      const params = new URLSearchParams(window.location.search);
      const taskParam = params.get('task');
      if (taskParam) {
        const found = t.find((x) => x.id === taskParam);
        if (found) setActiveTask(found);
      }
    };
    init();
  }, []);

  const handleProjectSave = async (patch) => {
    const updated = await base44.entities.Project.update(project.id, patch);
    setProject(updated);
  };

  const handleToggleTask = async (task) => {
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    const updated = await base44.entities.Task.update(task.id, {
      status: newStatus,
      completed_at: newStatus === 'done' ? new Date().toISOString() : null,
    });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    base44.entities.TaskHistory.create({
      task_id: task.id,
      project_id: task.project_id,
      action: newStatus === 'done' ? 'completed' : 'reopened',
      actor_name: identity?.name || (isAdmin ? 'Admin' : 'Client'),
      actor_type: 'client',
      old_value: task.status,
      new_value: newStatus,
      note: newStatus === 'done' ? 'Tâche validée' : 'Tâche rouverte',
    });
  };

  const handleTaskUpdated = (updated) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleTaskSave = async (task, patch, { reason = 'updated' } = {}) => {
    const updated = await base44.entities.Task.update(task.id, patch);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));

    let note = '';
    let oldVal = '';
    let newVal = '';
    if (reason === 'due_date_changed') {
      note = 'Échéance modifiée';
      oldVal = task.due_date || '—';
      newVal = updated.due_date || '—';
    } else if (reason === 'assigned') {
      note = `Responsable : ${updated.assignee_name || 'non assigné'}`;
      oldVal = task.assignee_name || '—';
      newVal = updated.assignee_name || '—';
    } else {
      note = 'Tâche mise à jour';
    }
    base44.entities.TaskHistory.create({
      task_id: task.id,
      project_id: task.project_id,
      action: reason,
      actor_name: identity?.name || (isAdmin ? 'Admin' : 'Client'),
      actor_type: 'client',
      old_value: oldVal,
      new_value: newVal,
      note,
    });

    if (
      updated.notify_assignee &&
      updated.assignee_email &&
      ['assigned', 'due_date_changed', 'updated'].includes(reason)
    ) {
      base44.functions
        .invoke('notifyTaskAssignee', {
          task_id: task.id,
          reason,
          actor_name: identity?.name || 'Admin',
        })
        .then((res) => {
          if (!isAdmin) return;
          const data = res?.data || {};
          if (data.success) {
            toast({
              title: '✉️ Notification envoyée',
              description: `E-mail envoyé à ${data.sent_to}`,
            });
          } else if (data.skipped) {
            toast({
              title: 'Notification non envoyée',
              description: data.reason || 'Conditions non remplies.',
            });
          }
        })
        .catch(() => {
          if (isAdmin) {
            toast({
              title: 'Échec de la notification',
              description: "L'e-mail n'a pas pu être envoyé.",
              variant: 'destructive',
            });
          }
        });

      // Slack notification (no-op if member has no webhook)
      base44.functions
        .invoke('notifyMemberSlack', {
          task_id: task.id,
          reason,
          actor_name: identity?.name || 'Admin',
        })
        .catch(() => {});
    }
    return updated;
  };

  const handleDeleteTask = async (task) => {
    await base44.entities.Task.delete(task.id);
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    setActiveTask(null);
    toast({ title: 'Tâche supprimée', description: `« ${task.title} » a été supprimée.` });
  };

  const handleAddTask = async ({ title, section: sectionName }) => {
    const sectionTasks = tasks.filter((t) => (t.section || 'Tâches') === sectionName);
    const nextOrder = sectionTasks.length
      ? Math.max(...sectionTasks.map((t) => t.order || 0)) + 1
      : 1;
    const created = await base44.entities.Task.create({
      project_id: project.id,
      title,
      section: sectionName,
      status: 'todo',
      priority: 'medium',
      order: nextOrder,
      creator_email: identity?.email || authUser?.email || null,
      creator_name: identity?.name || authUser?.full_name || null,
    });
    setTasks((prev) => [...prev, created]);
    base44.entities.TaskHistory.create({
      task_id: created.id,
      project_id: project.id,
      action: 'created',
      actor_name: identity?.name || 'Admin',
      actor_type: 'client',
      note: `Tâche ajoutée dans « ${sectionName} »`,
    });
  };

  const handleReorder = async ({ source, destination, draggableId }) => {
    const sourceSection = source.droppableId;
    const destSection = destination.droppableId;

    setTasks((prev) => {
      const next = [...prev];
      const moved = next.find((t) => t.id === draggableId);
      if (!moved) return prev;

      const bySection = {};
      next.forEach((t) => {
        const s = t.section || 'Tâches';
        bySection[s] = bySection[s] || [];
        bySection[s].push(t);
      });
      Object.keys(bySection).forEach((s) =>
        bySection[s].sort((a, b) => (a.order || 0) - (b.order || 0))
      );

      bySection[sourceSection] = (bySection[sourceSection] || []).filter(
        (t) => t.id !== draggableId
      );
      const dest = bySection[destSection] || [];
      dest.splice(destination.index, 0, { ...moved, section: destSection });
      bySection[destSection] = dest;

      const updated = [];
      Object.entries(bySection).forEach(([s, arr]) => {
        arr.forEach((t, i) => updated.push({ ...t, section: s, order: i + 1 }));
      });
      return updated;
    });

    const moved = tasks.find((t) => t.id === draggableId);
    if (moved) {
      const affectedSections = new Set([sourceSection, destSection]);
      Promise.resolve().then(async () => {
        const snapshot = await new Promise((resolve) => {
          setTasks((cur) => {
            resolve(cur);
            return cur;
          });
        });
        const updates = snapshot.filter((t) => affectedSections.has(t.section));
        await Promise.all(
          updates.map((t) =>
            base44.entities.Task.update(t.id, { section: t.section, order: t.order })
          )
        );
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) return null;

  const filteredTasks = tasks.filter((t) => {
    if (competencyTab !== 'ALL' && t.competency !== competencyTab) return false;
    if (!assigneeFilter) return true;
    if (assigneeFilter === '__unassigned__') return !t.assignee_name;
    return t.assignee_name === assigneeFilter;
  });

  // Permissions équipe (rôles applicatifs)
  const canConfigureColumns = isTeamAdmin && isProjectManager(authUser);
  const canMoveKanban = isAdmin || (isTeamAdmin && canMoveTaskAsTeam(authUser));
  const canAddViaKanban = isAdmin || isTeamAdmin;

  const handleKanbanMove = async (task, newColumnId) => {
    // Vérification permission : un Traffic Manager peut déplacer toutes les tâches
    if (!canMoveKanban) return;
    const updated = await base44.entities.Task.update(task.id, { kanban_column_id: newColumnId });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    base44.entities.TaskHistory.create({
      task_id: task.id,
      project_id: task.project_id,
      action: 'status_changed',
      actor_name: identity?.name || 'Équipe',
      actor_type: isTeamAdmin ? 'agency' : 'client',
      old_value: task.kanban_column_id || '—',
      new_value: newColumnId,
      note: 'Déplacée sur le Kanban',
    });
  };

  const handleKanbanCreate = async ({ title, kanban_column_id, competency }) => {
    if (!canAddViaKanban) return;
    const created = await base44.entities.Task.create({
      project_id: project.id,
      title,
      kanban_column_id,
      competency: competency || undefined,
      status: 'todo',
      priority: 'medium',
      creator_email: identity?.email || authUser?.email || null,
      creator_name: identity?.name || authUser?.full_name || null,
    });
    setTasks((prev) => [...prev, created]);
  };

  const handleColumnsChange = async (cols) => {
    const updated = await base44.entities.Project.update(project.id, { kanban_columns: cols });
    setProject(updated);
  };

  const progressTile = getOrderedTiles(project).find((t) => t.type === 'progress');

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur border-b border-border">
        <div className="w-full px-6 lg:px-10 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {isAdmin && (
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-foreground text-background font-medium">
                Admin
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <ShareProjectButton project={project} />
            {isAdmin && (
              <ThemeEditor
                theme={project.theme}
                onChange={(theme) => handleProjectSave({ theme })}
              />
            )}
            {isTeamAdmin && (
              <button
                onClick={() => navigate('/tools')}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition px-3 py-1.5 rounded-full hover:bg-muted"
                title="Retour aux outils"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Retour aux outils
              </button>
            )}
            <button
              onClick={() => setShowPermissions((s) => !s)}
              className="text-xs text-muted-foreground hover:text-foreground transition px-3 py-1.5 rounded-full hover:bg-muted"
            >
              {isAdmin ? 'Permissions' : 'Mode admin'}
            </button>
            <button
              onClick={() => {
                lockAdmin();
                navigate('/');
              }}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition px-3 py-1.5 rounded-full hover:bg-muted"
              title="Revenir à l'accès projet"
            >
              <LogOut className="w-3.5 h-3.5" />
              Se déconnecter
            </button>
          </div>
        </div>
      </header>

      <ThemeApplier theme={project.theme} />

      <main className="w-full px-6 lg:px-10 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[70fr_30fr] gap-8 items-start">
          {/* LEFT — Tâches (80% — colonne principale) */}
          {/* RIGHT — Bento sidebar (20% — sticky) */}
          <div className="lg:order-2 lg:sticky lg:top-[72px] lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto scrollbar-thin lg:pr-1">
            <BentoSidebar
              project={project}
              identity={identity}
              isAdmin={isAdmin}
              tasks={tasks}
              documents={documents}
              resources={resources}
              faqs={faqs}
              assigneeFilter={assigneeFilter}
              onProjectSave={handleProjectSave}
              onDocumentsChange={setDocuments}
              onOpenTask={setActiveTask}
            />
          </div>

          {/* LEFT — Tasks (80%) */}
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="min-w-0 lg:order-1"
          >
            {progressTile && tasks.length > 0 && (
              <div className="mb-6">
                <ProgressContent
                  tile={progressTile}
                  tasks={tasks}
                  project={project}
                  isAdmin={isAdmin}
                />
              </div>
            )}

            <div className="mb-5">
              <h2 className="font-serif text-3xl md:text-4xl text-foreground">Tâches</h2>
              <p className="text-muted-foreground mt-1 mb-4 text-sm">
                {isAdmin
                  ? "Suivez l'avancement et validez les étapes au fil de l'eau."
                  : 'Vous pouvez valider les tâches qui vous sont assignées, commenter et joindre des fichiers.'}
              </p>
              <ProjectViewSwitcher
                view={view}
                onViewChange={setView}
                competency={competencyTab}
                onCompetencyChange={setCompetencyTab}
              />
              {view === 'list' && (
                <TaskFilters tasks={tasks} value={assigneeFilter} onChange={setAssigneeFilter} />
              )}
            </div>

            {view === 'kanban' ? (
              <KanbanBoard
                project={project}
                tasks={filteredTasks}
                competency={competencyTab === 'ALL' ? null : competencyTab}
                canConfigure={canConfigureColumns}
                canMove={canMoveKanban}
                canAdd={canAddViaKanban}
                identity={identity}
                onTaskClick={setActiveTask}
                onTaskMove={handleKanbanMove}
                onTaskCreate={handleKanbanCreate}
                onColumnsChange={handleColumnsChange}
              />
            ) : view === 'gantt' ? (
              <GanttView
                tasks={filteredTasks}
                onOpen={setActiveTask}
                onSave={handleTaskSave}
                isAdmin={isAdmin}
                onReorder={async (orderedIds) => {
                  // Réordonne uniquement les tâches présentes dans la vue Gantt,
                  // sans impacter les autres (`order` = index + 1 dans la nouvelle liste).
                  const updates = orderedIds.map((id, i) => ({ id, order: i + 1 }));
                  setTasks((prev) =>
                    prev.map((t) => {
                      const u = updates.find((x) => x.id === t.id);
                      return u ? { ...t, order: u.order } : t;
                    })
                  );
                  await Promise.all(
                    updates.map((u) => base44.entities.Task.update(u.id, { order: u.order }))
                  );
                }}
              />
            ) : (
              <TaskList
                tasks={filteredTasks}
                onToggle={handleToggleTask}
                onOpen={setActiveTask}
                onAdd={handleAddTask}
                onReorder={handleReorder}
                onSave={handleTaskSave}
                isAdmin={isAdmin}
                identity={identity}
                members={project.members || []}
              />
            )}

            {showPermissions && (
              <div className="mt-10">
                <PermissionsPanel
                  tasks={tasks}
                  isAdmin={isAdmin}
                  identity={identity}
                  onAdminChange={setMasterUnlocked}
                  project={project}
                  onProjectSave={handleProjectSave}
                />
              </div>
            )}
          </motion.section>
        </div>
      </main>

      <TaskDetailDrawer
        task={activeTask ? tasks.find((t) => t.id === activeTask.id) || activeTask : null}
        identity={identity}
        onClose={() => setActiveTask(null)}
        onUpdated={handleTaskUpdated}
        onSave={handleTaskSave}
        onDelete={handleDeleteTask}
        isAdmin={isAdmin}
        members={project.members || []}
      />

      <ChatPanel projectId={project.id} identity={identity} />
    </div>
  );
}