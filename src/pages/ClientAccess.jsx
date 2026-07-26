import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowRight, Mail, AlertCircle, ChevronDown } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { setClientIdentity, getProjectPortalPath } from '@/lib/clientPortal';
import { useAuth } from '@/lib/AuthContext';
import UpSiteLogo from '@/components/UpSiteLogo';

const SUPPORT_EMAIL = 'julien.dufour@pumpup.fr';
const TEAM_ROLES = ['admin', 'manager', 'developpeur', 'traffic_manager'];

export default function ClientAccess() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoadingAuth, user } = useAuth();
  const [showClientForm, setShowClientForm] = useState(false);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  // Auto-redirect : si l'utilisateur est déjà authentifié (lien d'invitation, retour Google),
  // on le route automatiquement selon son rôle.
  useEffect(() => {
    if (isLoadingAuth || !isAuthenticated || !user) return;
    if (TEAM_ROLES.includes(user.role)) {
      navigate('/tools', { replace: true });
    }
    // Les utilisateurs avec rôle "client" restent sur cette page pour saisir leur e-mail
    // et accéder à leur projet (le portail utilise déjà l'auth Base44 via AuthContext).
  }, [isAuthenticated, isLoadingAuth, user, navigate]);

  const handleGoogleLogin = () => {
    base44.auth.redirectToLogin('/');
  };

  const handleClientSubmit = async (e) => {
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

    if (data.is_registered_user) {
      // Membre d'équipe → on l'oriente vers Google
      handleGoogleLogin();
      return;
    }

    setClientIdentity({
      name: data.display_name || cleanEmail.split('@')[0],
      email: cleanEmail,
    });

    if (data.email_sent) {
      setSent(true);
      return;
    }
    setError({ type: 'not_found' });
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
          <div className="mb-4">
            <UpSiteLogo size="lg" variant="mark" />
          </div>
          <h1 className="text-4xl font-semibold tracking-tight" style={{ color: '#0a2126' }}>
            UpSite
          </h1>
          <p className="text-sm mt-1" style={{ color: '#0a2126', opacity: 0.6 }}>
            Connectez-vous pour accéder à vos projets.
          </p>
        </div>

        {/* Main card */}
        <div
          className="rounded-2xl p-8 border shadow-sm space-y-5"
          style={{ background: '#ffffff', borderColor: 'rgba(10, 33, 38, 0.1)' }}
        >
          {/* Google login — primary action */}
          <Button
            onClick={handleGoogleLogin}
            className="w-full h-12 text-sm font-medium gap-3 rounded-xl border-0"
            style={{ background: '#0a2126', color: '#ffffff' }}
          >
            <GoogleIcon />
            Se connecter avec Google
          </Button>

          <p
            className="text-[11px] text-center leading-relaxed"
            style={{ color: '#0a2126', opacity: 0.55 }}
          >
            Réservé aux membres de l'équipe UpSite.
          </p>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px" style={{ background: 'rgba(10, 33, 38, 0.1)' }} />
            <span className="text-[11px] uppercase tracking-wider" style={{ color: '#0a2126', opacity: 0.45 }}>
              ou
            </span>
            <div className="flex-1 h-px" style={{ background: 'rgba(10, 33, 38, 0.1)' }} />
          </div>

          {/* Client magic link — secondary */}
          {sent ? (
            <div
              className="rounded-xl p-4 border text-center space-y-1"
              style={{ background: 'rgba(34,197,94,0.07)', borderColor: 'rgba(34,197,94,0.3)' }}
            >
              <div className="text-sm font-semibold" style={{ color: '#0a2126' }}>
                Lien envoyé ✉️
              </div>
              <div className="text-[12px] leading-relaxed" style={{ color: '#0a2126', opacity: 0.7 }}>
                Un lien d'accès à votre projet vient d'être envoyé à <strong>{email}</strong>. Vérifiez votre boîte de réception.
              </div>
            </div>
          ) : !showClientForm ? (
            <button
              onClick={() => setShowClientForm(true)}
              className="w-full text-sm py-2 rounded-lg flex items-center justify-center gap-1.5 hover:underline transition"
              style={{ color: '#f85126' }}
            >
              Vous êtes client ? Accédez via votre e-mail
              <ChevronDown className="w-4 h-4" />
            </button>
          ) : (
            <AnimatePresence>
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleClientSubmit}
                className="space-y-3"
              >
                <div>
                  <label
                    className="text-xs font-medium tracking-wide uppercase"
                    style={{ color: '#0a2126', opacity: 0.65 }}
                  >
                    Adresse e-mail liée à votre projet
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
                      className="h-11 pl-10 lowercase"
                      autoComplete="email"
                      autoFocus
                      required
                    />
                  </div>
                </div>

                {error?.type === 'invalid' && (
                  <div
                    className="text-sm px-3 py-2 rounded-md"
                    style={{ background: 'rgba(248, 81, 38, 0.1)', color: '#f85126' }}
                  >
                    {error.message}
                  </div>
                )}

                {error?.type === 'not_found' && (
                  <div
                    className="rounded-xl p-3 border"
                    style={{
                      background: 'rgba(248, 81, 38, 0.07)',
                      borderColor: 'rgba(248, 81, 38, 0.25)',
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: '#f85126' }} />
                      <div className="text-[12px] leading-relaxed" style={{ color: '#0a2126', opacity: 0.75 }}>
                        Cette adresse n'est associée à aucun projet. Contactez{' '}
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
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 text-sm font-medium gap-2 rounded-xl border-0"
                  style={{ background: '#f85126', color: '#ffffff' }}
                >
                  {loading ? 'Vérification…' : (
                    <>
                      Accéder à mon projet
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </motion.form>
            </AnimatePresence>
          )}
        </div>

        <p className="text-center text-[11px] mt-6" style={{ color: '#0a2126', opacity: 0.45 }}>
          © {new Date().getFullYear()} UpSite — Pas besoin de mot de passe.
        </p>
      </motion.div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.9 6.1 29.7 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.9 6.1 29.7 4 24 4 16 4 9.1 8.6 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.5 0 10.6-2.1 14.4-5.5l-6.6-5.6C29.8 34.6 27 36 24 36c-5.2 0-9.7-3.3-11.3-8l-6.5 5C9 39.4 16 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.8l6.6 5.6c-.5.4 7.3-5.3 7.3-15.4 0-1.3-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}