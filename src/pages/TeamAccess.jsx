import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, ArrowRight, ExternalLink } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';

export default function TeamAccess() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoadingAuth, user } = useAuth();

  React.useEffect(() => {
    if (!isLoadingAuth && isAuthenticated && user) {
      navigate('/projects', { replace: true });
    }
  }, [isAuthenticated, isLoadingAuth, user, navigate]);

  const handleLogin = () => {
    base44.auth.redirectToLogin(`${window.location.origin}/projects`);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6 py-10 relative overflow-hidden"
      style={{ background: '#efeae2' }}
    >
      {/* Decorative shapes */}
      <div
        className="absolute top-0 left-0 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: '#f75126' }}
      />
      <div
        className="absolute bottom-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
        style={{ background: '#112331' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Logo / Brand */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm"
            style={{ background: '#112331' }}
          >
            <Compass className="w-7 h-7" style={{ color: '#f75126' }} />
          </div>
          <h1
            className="font-serif text-4xl font-light tracking-tight"
            style={{ color: '#112331' }}
          >
            Boussole
          </h1>
          <p className="text-sm mt-1" style={{ color: '#112331', opacity: 0.6 }}>
            Pilotez vos projets clients en un seul endroit.
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-8 border shadow-sm"
          style={{ background: '#ffffff', borderColor: 'rgba(17, 35, 49, 0.1)' }}
        >
          <h2 className="font-serif text-2xl mb-1" style={{ color: '#112331' }}>
            Connexion équipe
          </h2>
          <p className="text-sm mb-6" style={{ color: '#112331', opacity: 0.65 }}>
            Accédez à vos projets et gérez vos clients.
          </p>

          <Button
            onClick={handleLogin}
            className="w-full h-11 text-sm font-medium gap-2 rounded-xl border-0"
            style={{ background: '#f75126', color: '#ffffff' }}
          >
            Se connecter
            <ArrowRight className="w-4 h-4" />
          </Button>

          <div
            className="mt-6 pt-6 border-t text-center text-xs"
            style={{ borderColor: 'rgba(17, 35, 49, 0.08)', color: '#112331', opacity: 0.55 }}
          >
            Vous êtes un client ?{' '}
            <a
              href="/"
              className="inline-flex items-center gap-1 underline hover:no-underline"
              style={{ color: '#f75126', opacity: 1 }}
            >
              Accès portail client <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div
          className="text-center text-[11px] mt-6"
          style={{ color: '#112331', opacity: 0.4 }}
        >
          © {new Date().getFullYear()} Boussole — Tous droits réservés
        </div>
      </motion.div>
    </div>
  );
}