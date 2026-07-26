import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, Wrench, Mail, ArrowRight, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { setMaintenanceClientIdentity } from '@/lib/maintenance';

const SUPPORT_EMAIL = 'julien.dufour@pumpup.fr';

export default function MaintenanceClientAccess() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError({ type: 'invalid' });
      return;
    }
    setLoading(true);
    const res = await base44.functions.invoke('validateMaintenanceEmail', { email: cleaned });
    setLoading(false);
    const data = res?.data || {};
    if (!data.authorized) {
      setError({ type: 'not_found' });
      return;
    }
    setMaintenanceClientIdentity({ email: cleaned, name: data.display_name });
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
      <div
        className="absolute top-0 left-0 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: '#f85126' }}
      />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm"
            style={{ background: '#0a2126' }}
          >
            <Compass className="w-7 h-7" style={{ color: '#f85126' }} />
          </div>
          <h1 className="text-4xl font-semibold tracking-tight" style={{ color: '#0a2126' }}>
            UpSite
          </h1>
          <p className="text-sm mt-1 flex items-center gap-1.5" style={{ color: '#0a2126', opacity: 0.6 }}>
            <Wrench className="w-3.5 h-3.5" /> Espace maintenance
          </p>
        </div>

        {sent ? (
          <div
            className="rounded-2xl p-8 border shadow-sm text-center space-y-3"
            style={{ background: '#fff', borderColor: 'rgba(10, 33, 38, 0.1)' }}
          >
            <Mail className="w-7 h-7 mx-auto" style={{ color: '#f85126' }} />
            <div className="text-lg font-semibold" style={{ color: '#0a2126' }}>
              Lien envoyé
            </div>
            <div className="text-sm leading-relaxed" style={{ color: '#0a2126', opacity: 0.7 }}>
              Un lien d'accès à votre espace maintenance vient d'être envoyé à <strong>{email}</strong>.
            </div>
          </div>
        ) : (
        <form
          onSubmit={submit}
          className="rounded-2xl p-8 border shadow-sm space-y-4"
          style={{ background: '#fff', borderColor: 'rgba(10, 33, 38, 0.1)' }}
        >
          <div>
            <label className="text-xs font-medium tracking-wide uppercase" style={{ color: '#0a2126', opacity: 0.65 }}>
              Adresse e-mail
            </label>
            <div className="relative mt-2">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#0a2126', opacity: 0.5 }} />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="h-12 pl-10 lowercase"
                autoFocus
                required
              />
            </div>
            <p className="text-[11px] mt-2 leading-relaxed" style={{ color: '#0a2126', opacity: 0.55 }}>
              Saisissez l'adresse e-mail liée à votre site sous contrat.
            </p>
          </div>

          {error?.type === 'invalid' && (
            <div className="text-sm px-3 py-2 rounded-md" style={{ background: 'rgba(248, 81, 38, 0.1)', color: '#f85126' }}>
              Adresse e-mail invalide.
            </div>
          )}
          {error?.type === 'not_found' && (
            <div className="rounded-xl p-4 border" style={{ background: 'rgba(248, 81, 38, 0.07)', borderColor: 'rgba(248, 81, 38, 0.25)' }}>
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: '#f85126' }} />
                <div>
                  <div className="text-sm font-medium mb-1" style={{ color: '#0a2126' }}>
                    Aucun site trouvé pour cette adresse
                  </div>
                  <div className="text-[13px] leading-relaxed" style={{ color: '#0a2126', opacity: 0.7 }}>
                    Pour ouvrir un contrat, contactez{' '}
                    <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-medium" style={{ color: '#f85126' }}>
                      {SUPPORT_EMAIL}
                    </a>.
                  </div>
                </div>
              </div>
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full h-12 gap-2 rounded-xl border-0" style={{ background: '#f85126', color: '#fff' }}>
            {loading ? 'Vérification…' : (
              <>
                Accéder à mon espace
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </form>
        )}

        <p className="text-center text-[11px] mt-6" style={{ color: '#0a2126', opacity: 0.45 }}>
          UpSite — Service maintenance
        </p>
      </motion.div>
    </div>
  );
}