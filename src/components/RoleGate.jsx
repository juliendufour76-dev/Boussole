import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

/**
 * Restreint l'accès d'une page à une liste de rôles.
 * - `admin` a toujours accès (full access).
 * - Les autres rôles passent uniquement s'ils sont listés dans `allow`.
 *
 * Usage :
 *   <RoleGate allow={['developpeur']}>
 *     <PageInterne />
 *   </RoleGate>
 */
export default function RoleGate({ allow = [], children }) {
  const { user } = useAuth();
  const role = user?.role;

  const allowed = role === 'admin' || allow.includes(role);

  if (allowed) return children;

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-background">
      <div className="max-w-md w-full text-center space-y-5">
        <div className="w-12 h-12 mx-auto rounded-full bg-destructive/10 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6 text-destructive" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-3xl text-foreground">Accès restreint</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Cette page est réservée aux administrateurs et développeurs. Votre compte
            ({role || 'rôle inconnu'}) ne dispose pas des autorisations nécessaires.
          </p>
        </div>
        <Link
          to="/projects"
          className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition"
        >
          Retour aux projets
        </Link>
      </div>
    </div>
  );
}