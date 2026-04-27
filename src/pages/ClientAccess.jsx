import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowRight, Compass, Mail, AlertCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { setClientIdentity } from '@/lib/clientPortal';

const SUPPORT_EMAIL = 'julien.dufour@pumpup.fr';

export default function ClientAccess() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleEnter = async (e) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError({ type: 'invalid', message: 'Saisissez une adresse e-mail valide.' });
      return;
    }

    setLoading(true);
    const res = await base44.functions.invoke('validateAccessEmail', { email: cleanEmail });
    setLoading(false);

    const data = res?.data || {};
    if (!data.authorized) {
      setError({ type: 'not_found' });
      return;
    }

    // Team members (Base44 registered users) → must log in via Google OAuth
    if (data.is_registered_user) {
      navigate('/connexion');
      return;
    }

    // Clients → magic link, direct access to their portal
    setClientIdentity({
      name: data.display_name || cleanEmail.split('@')[0],
      email: cleanEmail,
    });

    const projects = data.projects || [];
    if (projects.length === 1 && projects[0].access_token) {
      navigate(`/portail?token=${encodeURIComponent(projects[0].access_token)}`);
    } else if (projects.length > 1) {
      // Multiple projects: open the first one for now (clients rarely have multiple)
      navigate(`/portail?token=${encodeURIComponent(projects[0].access_token)}`);
    } else {
      setError({ type: 'not_found' });
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6 py-10 relative overflow-hidden"
      style={{ background: '#efe8e0' }}
    >
      {/* Decorative shapes */}
      <div
        className="absolute top-0 left-0 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: '#f85126' }}
      />
      <div
        className="absolute bottom-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
        style={{ background: '#0a2126' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm"
            style={{ background: '#0a2126' }}
          >
            <Compass className="w-7 h-7" style={{ color: '#f85126' }} />
          </div>
          <h1
            className="text-4xl font-semibold tracking-tight"
            style={{ color: '#0a2126' }}
          >
            Boussole
          </h1>
          <p className="text-sm mt-1" style={{ color: '#0a2126', opacity: 0.6 }}>
            Accédez à vos projets en un clic.
          </p>
        </div>

        {/* Card */}
        <form
          onSubmit={handleEnter}
          className="rounded-2xl p-8 border shadow-sm space-y-4"
          style={{ background: '#ffffff', borderColor: 'rgba(10, 33, 38, 0.1)' }}
        >
          <div>
            <label
              className="text-xs font-medium tracking-wide uppercase"
              style={{ color: '#0a2126', opacity: 0.65 }}
            >
              Adresse e-mail
            </label>
            <div className="relative mt-2">
              <Mail
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                style={{ color: '#0a2126', opacity: 0.5 }}
              />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="h-12 pl-10 lowercase"
                autoComplete="email"
                autoFocus
                required
              />
            </div>
            <p
              className="text-[11px] mt-2 leading-relaxed"
              style={{ color: '#0a2126', opacity: 0.55 }}
            >
              Renseignez l'adresse e-mail liée à votre projet (responsable de tâche, membre ou
              utilisateur).
            </p>
          </div>

          {error?.type === 'invalid' && (
            <div
              className="text-sm px-3 py-2 rounded-md"
              style={{
                background: 'rgba(248, 81, 38, 0.1)',
                color: '#f85126',
              }}
            >
              {error.message}
            </div>
          )}

          {error?.type === 'not_found' && (
            <div
              className="rounded-xl p-4 border"
              style={{
                background: 'rgba(248, 81, 38, 0.07)',
                borderColor: 'rgba(248, 81, 38, 0.25)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="w-4 h-4 mt-0.5 shrink-0"
                  style={{ color: '#f85126' }}
                />
                <div>
                  <div
                    className="text-sm font-medium mb-1"
                    style={{ color: '#0a2126' }}
                  >
                    Cette adresse n'est associée à aucun projet
                  </div>
                  <div
                    className="text-[13px] leading-relaxed"
                    style={{ color: '#0a2126', opacity: 0.7 }}
                  >
                    Pour obtenir un accès, contactez{' '}
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="underline font-medium"
                      style={{ color: '#f85126' }}
                    >
                      {SUPPORT_EMAIL}
                    </a>
                    .
                  </div>
                </div>
              </div>
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 text-sm font-medium gap-2 rounded-xl border-0"
            style={{ background: '#f85126', color: '#ffffff' }}
          >
            {loading ? 'Vérification…' : (
              <>
                Accéder à mon projet
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </form>

        <p
          className="text-center text-[11px] mt-6"
          style={{ color: '#0a2126', opacity: 0.45 }}
        >
          © {new Date().getFullYear()} Boussole — Pas besoin de mot de passe.
        </p>
      </motion.div>
    </div>
  );
}