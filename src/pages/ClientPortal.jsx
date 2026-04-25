import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { getProjectTokenFromUrl, loadProjectByToken, getClientIdentity } from '@/lib/clientPortal';
import { isAdminUnlocked } from '@/lib/permissions';

import PortalHeader from '@/components/portal/PortalHeader';
import OnboardingVideo from '@/components/portal/OnboardingVideo';
import ProgressOverview from '@/components/portal/ProgressOverview';
import TaskList from '@/components/portal/TaskList';
import TaskDetailDrawer from '@/components/portal/TaskDetailDrawer';
import AdminSection from '@/components/portal/AdminSection';
import ResourcesSection from '@/components/portal/ResourcesSection';
import FAQSection from '@/components/portal/FAQSection';
import KeyDatesView from '@/components/portal/KeyDatesView';
import TaskFilters from '@/components/portal/TaskFilters';
import ChatPanel from '@/components/portal/ChatPanel';
import PermissionsPanel from '@/components/portal/PermissionsPanel';

export default function ClientPortal() {
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [resources, setResources] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState('overview');
  const [assigneeFilter, setAssigneeFilter] = useState(null);
  const [isAdmin, setIsAdmin] = useState(() => isAdminUnlocked());

  const identity = getClientIdentity();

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
        .catch(() => {});
    }
    return updated;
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

  const navItems = [
    { id: 'overview', label: "Vue d'ensemble" },
    { id: 'tasks', label: 'Tâches', count: tasks.length },
    { id: 'admin', label: 'Administratif', count: documents.length },
    { id: 'permissions', label: 'Permissions' },
    { id: 'resources', label: 'Ressources', count: resources.length },
    { id: 'faq', label: 'FAQ', count: faqs.length },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ background: project.color || 'hsl(var(--brand))' }}
            />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Projet</div>
              <div className="font-serif text-lg leading-tight truncate">{project.name}</div>
            </div>
            {isAdmin && (
              <span className="ml-2 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-foreground text-background font-medium">
                Admin
              </span>
            )}
          </div>
          <nav className="hidden md:flex gap-1 flex-wrap justify-end">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id);
                  document
                    .getElementById(`section-${item.id}`)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                  section === item.id
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
                {item.count !== undefined && item.count > 0 && (
                  <span className="ml-1.5 text-[10px] opacity-70 font-mono">{item.count}</span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-16">
        {/* Hero */}
        <section id="section-overview">
          <PortalHeader
            project={project}
            identity={identity}
            isAdmin={isAdmin}
            onProjectSave={handleProjectSave}
          />
        </section>

        {/* Onboarding + progress */}
        <section className="grid md:grid-cols-2 gap-6">
          {project.onboarding_video_url && <OnboardingVideo url={project.onboarding_video_url} />}
          <div className={project.onboarding_video_url ? '' : 'md:col-span-2'}>
            <ProgressOverview tasks={tasks} />
          </div>
        </section>

        {/* Tasks */}
        <motion.section
          id="section-tasks"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <div className="mb-6">
            <h2 className="font-serif text-3xl md:text-4xl text-foreground">Tâches</h2>
            <p className="text-muted-foreground mt-1 mb-5">
              {isAdmin
                ? "Suivez l'avancement et validez les étapes au fil de l'eau."
                : 'Vous pouvez valider les tâches qui vous sont assignées, commenter et joindre des fichiers.'}
            </p>
            <TaskFilters tasks={tasks} value={assigneeFilter} onChange={setAssigneeFilter} />
          </div>
          <TaskList
            tasks={tasks.filter((t) => {
              if (!assigneeFilter) return true;
              if (assigneeFilter === '__unassigned__') return !t.assignee_name;
              return t.assignee_name === assigneeFilter;
            })}
            onToggle={handleToggleTask}
            onOpen={setActiveTask}
            onAdd={handleAddTask}
            onReorder={handleReorder}
            onSave={handleTaskSave}
            isAdmin={isAdmin}
            identity={identity}
          />
        </motion.section>

        {/* Key dates */}
        <section id="section-dates">
          <KeyDatesView
            project={project}
            tasks={tasks}
            assigneeFilter={assigneeFilter}
            onOpenTask={setActiveTask}
          />
        </section>

        {/* Admin */}
        <section id="section-admin">
          <AdminSection
            documents={documents}
            projectId={project.id}
            isAdmin={isAdmin}
            onChange={setDocuments}
          />
        </section>

        {/* Permissions */}
        <section id="section-permissions">
          <PermissionsPanel
            tasks={tasks}
            isAdmin={isAdmin}
            identity={identity}
            onAdminChange={setIsAdmin}
          />
        </section>

        {/* Resources */}
        <section id="section-resources">
          <ResourcesSection resources={resources} />
        </section>

        {/* FAQ */}
        <section id="section-faq">
          <FAQSection faqs={faqs} />
        </section>

        <footer className="pt-10 pb-20 text-center text-xs text-muted-foreground">
          <p>Espace client sécurisé · Aucun compte requis</p>
        </footer>
      </main>

      <TaskDetailDrawer
        task={activeTask ? tasks.find((t) => t.id === activeTask.id) || activeTask : null}
        identity={identity}
        onClose={() => setActiveTask(null)}
        onUpdated={handleTaskUpdated}
        onSave={handleTaskSave}
        isAdmin={isAdmin}
      />

      <ChatPanel projectId={project.id} identity={identity} />
    </div>
  );
}