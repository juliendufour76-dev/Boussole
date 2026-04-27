import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, LogOut, Plus, Search, Wrench, ArrowRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ProjectCard from '@/components/dashboard/ProjectCard';
import NewProjectCard from '@/components/dashboard/NewProjectCard';
import NewProjectDialog from '@/components/dashboard/NewProjectDialog';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingAuth, logout } = useAuth();
  const [projects, setProjects] = useState([]);
  const [tasksByProject, setTasksByProject] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      navigate('/connexion', { replace: true });
    }
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const load = async () => {
      setLoading(true);
      const all = await base44.entities.Project.list('-updated_date', 200);
      const email = (user.email || '').toLowerCase();
      // Développeurs et admins voient tous les projets
      const isDevOrAdmin = user.role === 'admin' || user.role === 'developpeur';
      const accessible = isDevOrAdmin
        ? all
        : all.filter((p) => {
            if (p.created_by && p.created_by.toLowerCase() === email) return true;
            const members = Array.isArray(p.members) ? p.members : [];
            return members.some((m) => (m.email || '').toLowerCase() === email);
          });
      setProjects(accessible);

      const taskMap = {};
      await Promise.all(
        accessible.map(async (p) => {
          const t = await base44.entities.Task.filter({ project_id: p.id }, '-updated_date', 500);
          taskMap[p.id] = t;
        })
      );
      setTasksByProject(taskMap);
      setLoading(false);
    };
    load();
  }, [isAuthenticated, user]);

  const filtered = projects.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (p.name || '').toLowerCase().includes(q) ||
      (p.client_name || '').toLowerCase().includes(q)
    );
  });

  const openProject = (project) => {
    if (project.access_token) {
      navigate(`/portail?token=${encodeURIComponent(project.access_token)}`);
    }
  };

  const handleArchiveToggle = async (project) => {
    const newStatus = project.status === 'archived' ? 'active' : 'archived';
    const updated = await base44.entities.Project.update(project.id, { status: newStatus });
    setProjects((prev) => prev.map((p) => (p.id === project.id ? updated : p)));
  };

  const handleDelete = async (project) => {
    await base44.entities.Project.delete(project.id);
    setProjects((prev) => prev.filter((p) => p.id !== project.id));
  };

  if (isLoadingAuth || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/60 backdrop-blur bg-background/85">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-foreground">
              <Compass className="w-4 h-4 text-primary" />
            </div>
            <div>
              <div className="text-lg font-semibold leading-tight text-foreground">
                Boussole
              </div>
              <div className="text-[11px] text-muted-foreground">
                {user?.full_name || user?.email}
              </div>
            </div>
          </div>
          <Button
            onClick={() => logout()}
            variant="ghost"
            size="sm"
            className="gap-2 rounded-full text-foreground"
          >
            <LogOut className="w-3.5 h-3.5" /> Se déconnecter
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Outils */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Outils
          </div>
          <button
            onClick={() => navigate('/maintenance')}
            className="group w-full md:w-auto md:inline-flex text-left rounded-2xl bg-card border border-border/60 p-5 hover:border-primary/40 hover:shadow-md transition flex items-center gap-4"
          >
            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-primary/10 text-primary shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                Maintenance Pump up
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition" />
              </div>
              <div className="text-xs text-muted-foreground">
                Ticketing, parc client & support technique
              </div>
            </div>
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
                Vos projets
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {projects.length} projet{projects.length > 1 ? 's' : ''}{' '}
                accessible{projects.length > 1 ? 's' : ''}.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher…"
                  className="pl-9 h-10 rounded-xl border-0 w-64 bg-card text-foreground"
                />
              </div>
            </div>
          </div>
        </motion.div>

        {projects.length === 0 ? (
          <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
            <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center bg-background">
              <Plus className="w-5 h-5 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-foreground">
              Aucun projet pour le moment
            </h3>
            <p className="text-sm max-w-md mx-auto text-muted-foreground">
              Vous n'avez pas encore de projet associé à votre compte. Demandez à un administrateur
              de vous ajouter en tant que membre.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl p-8 text-center text-muted-foreground">
            Aucun projet ne correspond à « {search} ».
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                tasks={tasksByProject[project.id] || []}
                onClick={() => openProject(project)}
                onArchiveToggle={handleArchiveToggle}
                onDelete={handleDelete}
              />
            ))}
            <NewProjectCard onClick={() => setNewProjectOpen(true)} />
          </div>
        )}
      </main>

      <NewProjectDialog
        open={newProjectOpen}
        onOpenChange={setNewProjectOpen}
        onCreated={(project) => setProjects((prev) => [project, ...prev])}
      />
    </div>
  );
}