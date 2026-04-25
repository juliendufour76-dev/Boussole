import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { setClientIdentity } from '@/lib/clientPortal';

export default function ClientAccess() {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('token');
    if (t) setToken(t);
  }, []);

  const handleEnter = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const projects = await base44.entities.Project.filter({ access_token: token.trim() });
    setLoading(false);
    if (!projects[0]) {
      setError("Lien invalide. Vérifiez le code reçu par e-mail.");
      return;
    }
    if (name) setClientIdentity({ name, email });
    navigate(`/portail?token=${token.trim()}`);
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
            Aucun compte requis. Entrez simplement votre code d'accès reçu par e‑mail.
          </p>
        </div>

        <form onSubmit={handleEnter} className="space-y-4 bg-card border border-border rounded-2xl p-8 shadow-sm">
          <div>
            <label className="text-xs font-medium text-muted-foreground tracking-wide uppercase">Code d'accès</label>
            <Input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ex. proj-aurora-2026"
              className="mt-2 h-12 font-mono"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground tracking-wide uppercase">Prénom (optionnel)</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Marie"
                className="mt-2 h-11"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground tracking-wide uppercase">E-mail (optionnel)</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="mt-2 h-11"
              />
            </div>
          </div>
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
          Vos informations restent confidentielles. Le lien d'accès est unique à votre projet.
        </p>
      </motion.div>
    </div>
  );
}