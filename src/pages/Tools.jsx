import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, Wrench, Briefcase, Menu } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import UpSiteLogo from '@/components/UpSiteLogo';
import CircularNavigation from '@/components/ui/circular-navigation';

const TOOLS = [
  {
    id: 'webprojects',
    title: 'Projet Web',
    description: 'Pilotez vos projets clients : tâches, documents, ressources et timeline.',
    icon: Briefcase,
    href: '/webprojects',
    name: 'Projet Web',
  },
  {
    id: 'maintenance',
    title: 'Maintenance Pump up',
    description: 'Ticketing, parc client & support technique.',
    icon: Wrench,
    href: '/maintenance',
    name: 'Maintenance',
  },
];

export default function Tools() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingAuth, logout } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const toggleMenu = () => setNavOpen((s) => !s);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      navigate('/connexion', { replace: true });
    }
  }, [isAuthenticated, isLoadingAuth, navigate]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/60 backdrop-blur bg-background/85">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <UpSiteLogo size="sm" variant="mark" />
            <div>
              <div className="text-lg font-semibold leading-tight text-foreground">
                UpSite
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

      <main className="max-w-5xl mx-auto px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 text-center"
        >
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Vos outils
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
            Vers quel outil souhaitez-vous aller&nbsp;?
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Choisissez un espace pour démarrer.
          </p>
        </motion.div>

        <div className="flex flex-col items-center gap-6">
          {TOOLS.map((tool, i) => (
            <motion.button
              key={tool.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + i * 0.05 }}
              onClick={() => navigate(tool.href)}
              className="group w-full max-w-md text-left rounded-2xl bg-card border border-border/60 p-7 hover:border-primary/40 hover:shadow-md transition flex items-center gap-5"
            >
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-primary/10 text-primary shrink-0">
                <tool.icon className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-lg font-semibold text-foreground">{tool.title}</div>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {tool.description}
                </p>
              </div>
            </motion.button>
          ))}

          <div className="my-6 w-full max-w-md flex items-center gap-4">
            <div className="h-px flex-1 bg-border/60" />
            <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              ou
            </span>
            <div className="h-px flex-1 bg-border/60" />
          </div>

          <Button
            onClick={toggleMenu}
            size="lg"
            className="gap-2 rounded-full px-8"
          >
            <Menu className="w-4 h-4" />
            Navigation circulaire
          </Button>
        </div>
      </main>

      <CircularNavigation
        navItems={TOOLS}
        isOpen={navOpen}
        toggleMenu={toggleMenu}
      />
    </div>
  );
}