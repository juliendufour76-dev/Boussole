import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { getProjectTokenFromUrl, loadProjectByToken, getClientIdentity } from '@/lib/clientPortal';

import PortalHeader from '@/components/portal/PortalHeader';
import OnboardingVideo from '@/components/portal/OnboardingVideo';
import ProgressOverview from '@/components/portal/ProgressOverview';
import TaskList from '@/components/portal/TaskList';
import TaskDetailDrawer from '@/components/portal/TaskDetailDrawer';
import AdminSection from '@/components/portal/AdminSection';
import ResourcesSection from '@/components/portal/ResourcesSection';
import FAQSection from '@/components/portal/FAQSection';
import KeyDatesCalendar from '@/components/portal/KeyDatesCalendar';
import ChatPanel from '@/components/portal/ChatPanel';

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
      actor_name: identity?.name || 'Client',
      actor_type: 'client',
      old_value: task.status,
      new_value: newStatus,
      note: newStatus === 'done' ? 'Tâche validée' : 'Tâche rouverte',
    });
  };

  const handleTaskUpdated = (updated) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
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
    { id: 'overview', label: 'Vue d\'ensemble' },
    { id: 'tasks', label: 'Tâches', count: tasks.length },
    { id: 'admin', label: 'Administratif', count: documents.length },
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
          </div>
          <nav className="hidden md:flex gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id);
                  document.getElementById(`section-${item.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
          <PortalHeader project={project} identity={identity} />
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
          <div className="mb-8">
            <h2 className="font-serif text-3xl md:text-4xl text-foreground">Tâches</h2>
            <p className="text-muted-foreground mt-1">Suivez l'avancement et validez les étapes au fil de l'eau.</p>
          </div>
          <TaskList tasks={tasks} onToggle={handleToggleTask} onOpen={setActiveTask} />
        </motion.section>

        {/* Key dates */}
        <section id="section-dates">
          <KeyDatesCalendar project={project} />
        </section>

        {/* Admin + resources side by side on large screens */}
        <section id="section-admin" className="grid lg:grid-cols-2 gap-10">
          <AdminSection documents={documents} />
          <div id="section-resources">
            <ResourcesSection resources={resources} />
          </div>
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
        task={activeTask}
        identity={identity}
        onClose={() => setActiveTask(null)}
        onUpdated={handleTaskUpdated}
      />

      <ChatPanel projectId={project.id} identity={identity} />
    </div>
  );
}