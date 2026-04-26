import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles, Globe } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { setClientIdentity, normalizeDomain } from '@/lib/clientPortal';

export default function ClientAccess() {
  const navigate = useNavigate();
  const [domain, setDomain] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('token') || params.get('domain');
    if (t) setDomain(t);
  }, []);

  const handleEnter = async (e) => {
    e.preventDefault();
    setError('');
    const normalized = normalizeDomain(domain);
    if (!normalized) {
      setError('Saisissez le nom de domaine de votre site (ex. pumpup.fr).');
      return;
    }
    if (!name.trim() || !email.trim()) {
      setError("Indiquez votre prénom et votre e-mail pour être reconnu sur vos tâches.");
      return;
    }
    setLoading(true);
    const projects = await base44.entities.Project.filter({ access_token: normalized });
    setLoading(false);
    if (!projects[0]) {
      setError("Domaine inconnu. Vérifiez l'orthographe (ex. pumpup.fr).");
      return;
    }
    setClientIdentity({ name: name.trim(), email: email.trim().toLowerCase() });
    navigate(`/portail?token=${normalized}`);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 py-12 relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-brand/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gold/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-medium tracking-wide mb-6">
            <Sparkles className="w-3 h-3" />
            ESPACE CLIENT
          </div>
          <h1 className="font-serif text-5xl md:text-6xl font-light text-foreground mb-4 leading-[1.05] tracking-tight">
            Bienvenue sur<br />
            <span className="italic text-brand">votre projet.</span>
          </h1>
          <p className="text-muted-foreground text-pretty max-w-sm mx-auto">
            Aucun compte requis. Saisissez le nom de domaine de votre site et identifiez-vous
            pour accéder à vos tâches.
          </p>
        </div>

        <form onSubmit={handleEnter} className="space-y-4 bg-card border border-border rounded-2xl p-8 shadow-sm">
          <div>
            <label className="text-xs font-medium text-muted-foreground tracking-wide uppercase">
              Nom de domaine du site
            </label>
            <div className="relative mt-2">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="ex. pumpup.fr"
                className="h-12 pl-10 font-mono lowercase"
                autoComplete="off"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground tracking-wide uppercase">
                Prénom
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Marie"
                className="mt-2 h-11"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground tracking-wide uppercase">
                E-mail
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="mt-2 h-11"
                required
              />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Votre e-mail sert à vous reconnaître comme responsable des tâches qui vous sont
            assignées (validation, commentaires, pièces jointes).
          </p>
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md">{error}</div>
          )}
          <Button type="submit" disabled={loading} className="w-full h-12 group">
            {loading ? 'Vérification...' : (
              <>
                Accéder à mon projet
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground mt-8">
          Vos informations restent confidentielles. L'accès est lié au domaine de votre projet.
        </p>
      </motion.div>
    </div>
  );
}