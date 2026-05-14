import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, Wrench, Briefcase, ArrowRight, Building2, Package } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import UpSiteLogo from '@/components/UpSiteLogo';

const TOOLS = [
  {
    id: 'webprojects',
    title: 'Projet Web',
    description: 'Pilotez vos projets clients : tâches, documents, ressources et timeline.',
    icon: Briefcase,
    to: '/webprojects',
  },
  {
    id: 'clients',
    title: 'Clients',
    description: 'Gérez vos clients et l\u2019affectation des Traffic Managers (SEO, SEA, Data).',
    icon: Building2,
    to: '/clients',
  },
  {
    id: 'products',
    title: 'Produits & Contrats',
    description: 'Catalogue de prestations par taxonomie (SEO, SEA, Data, Dev) et contrats associés.',
    icon: Package,
    to: '/products',
  },
  {
    id: 'maintenance',
    title: 'Maintenance Pump up',
    description: 'Ticketing, parc client & support technique.',
    icon: Wrench,
    to: '/maintenance',
  },
];

export default function Tools() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingAuth, logout } = useAuth();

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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {TOOLS.map((tool, i) => {
            const Icon = tool.icon;
            return (
              <motion.button
                key={tool.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.05 }}
                onClick={() => navigate(tool.to)}
                className="group text-left rounded-2xl bg-card border border-border/60 p-7 hover:border-primary/40 hover:shadow-md transition flex items-start gap-5"
              >
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-primary/10 text-primary shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-lg font-semibold text-foreground flex items-center gap-2">
                    {tool.title}
                    <ArrowRight className="w-4 h-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition" />
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </main>
    </div>
  );
}