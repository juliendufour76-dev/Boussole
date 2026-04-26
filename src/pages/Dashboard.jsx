import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, LogOut, Plus, Search } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ProjectCard from '@/components/dashboard/ProjectCard';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingAuth, logout } = useAuth();
  const [projects, setProjects] = useState([]);
  const [tasksByProject, setTasksByProject] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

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
      // Filter: user is the creator, or listed in members
      const email = (user.email || '').toLowerCase();
      const accessible = all.filter((p) => {
        if (p.created_by && p.created_by.toLowerCase() === email) return true;
        const members = Array.isArray(p.members) ? p.members : [];
        return members.some((m) => (m.email || '').toLowerCase() === email);
      });
      setProjects(accessible);

      // Load tasks per project (in parallel, lightweight)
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

  if (isLoadingAuth || loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: '#efeae2' }}
      >
        <div
          className="w-8 h-8 border-2 rounded-full animate-spin"
          style={{
            borderColor: 'rgba(17, 35, 49, 0.15)',
            borderTopColor: '#f75126',
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#efeae2' }}>
      {/* Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur"
        style={{
          background: 'rgba(239, 234, 226, 0.85)',
          borderColor: 'rgba(17, 35, 49, 0.1)',
        }}
      >
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: '#112331' }}
            >
              <Compass className="w-4 h-4" style={{ color: '#f75126' }} />
            </div>
            <div>
              <div
                className="font-serif text-lg leading-tight"
                style={{ color: '#112331' }}
              >
                Boussole
              </div>
              <div
                className="text-[11px]"
                style={{ color: '#112331', opacity: 0.55 }}
              >
                {user?.full_name || user?.email}
              </div>
            </div>
          </div>
          <Button
            onClick={() => logout()}
            variant="ghost"
            size="sm"
            className="gap-2 rounded-full"
            style={{ color: '#112331' }}
          >
            <LogOut className="w-3.5 h-3.5" /> Se déconnecter
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <h1
                className="font-serif text-4xl md:text-5xl font-light tracking-tight"
                style={{ color: '#112331' }}
              >
                Vos projets
              </h1>
              <p
                className="mt-2 text-sm"
                style={{ color: '#112331', opacity: 0.65 }}
              >
                {projects.length} projet{projects.length > 1 ? 's' : ''}{' '}
                accessible{projects.length > 1 ? 's' : ''}.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: '#112331', opacity: 0.5 }}
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher…"
                  className="pl-9 h-10 rounded-xl border-0 w-64"
                  style={{
                    background: '#ffffff',
                    color: '#112331',
                  }}
                />
              </div>
            </div>
          </div>
        </motion.div>

        {projects.length === 0 ? (
          <div
            className="rounded-2xl p-12 text-center border"
            style={{
              background: '#ffffff',
              borderColor: 'rgba(17, 35, 49, 0.08)',
            }}
          >
            <div
              className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center"
              style={{ background: '#efeae2' }}
            >
              <Plus className="w-5 h-5" style={{ color: '#112331', opacity: 0.5 }} />
            </div>
            <h3
              className="font-serif text-xl mb-2"
              style={{ color: '#112331' }}
            >
              Aucun projet pour le moment
            </h3>
            <p
              className="text-sm max-w-md mx-auto"
              style={{ color: '#112331', opacity: 0.6 }}
            >
              Vous n'avez pas encore de projet associé à votre compte. Demandez à un administrateur
              de vous ajouter en tant que membre.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="rounded-2xl p-8 text-center"
            style={{ color: '#112331', opacity: 0.6 }}
          >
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
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}