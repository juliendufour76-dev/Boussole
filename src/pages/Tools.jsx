import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import UpSiteLogo from '@/components/UpSiteLogo';
import { MenuVertical } from '@/components/ui/menu-vertical';

const TOOLS = [
  { label: 'Projet Web', href: '/webprojects' },
  { label: 'Maintenance Pump up', href: '/maintenance' },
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
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground font-sans">
            Vers quel outil souhaitez-vous aller&nbsp;?
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Choisissez un espace pour démarrer.
          </p>
        </motion.div>

        <div className="flex justify-center">
          <MenuVertical menuItems={TOOLS} />
        </div>
      </main>
    </div>
  );
}