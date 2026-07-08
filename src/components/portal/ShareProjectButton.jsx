import React, { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users, ChevronDown, Copy, Check, ExternalLink, Mail } from 'lucide-react';
import { getProjectPortalPath } from '@/lib/clientPortal';

/**
 * CTA "Partager" affiché dans le header du portail projet.
 * Le portail `/portail/:token` est déjà accessible en lecture sans authentification :
 * ce bouton se contente d'exposer le lien pour faciliter son partage.
 */
export default function ShareProjectButton({ project }) {
  const [copied, setCopied] = useState(false);

  if (!project?.access_token) return null;

  const url = `${window.location.origin}${getProjectPortalPath(project.access_token)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard indisponible → l'utilisateur peut copier manuellement depuis le champ */
    }
  };

  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    `Projet ${project.name}`
  )}&body=${encodeURIComponent(
    `Bonjour,\n\nVous pouvez consulter le projet « ${project.name} » ici :\n${url}\n\nAucune connexion n'est requise.`
  )}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 rounded-full gap-1.5 pl-3 pr-2 text-xs border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
        >
          <Users className="w-3.5 h-3.5" />
          Partager
          <ChevronDown className="w-3.5 h-3.5 opacity-70" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-4">
        <div className="space-y-3">
          <div>
            <p className="text-sm font-medium text-foreground">Partager le projet</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Toute personne avec ce lien pourra consulter le projet en lecture, sans se connecter.
            </p>
          </div>

          <div className="flex gap-2">
            <Input
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
              className="h-9 text-xs font-mono flex-1"
            />
            <Button
              type="button"
              size="sm"
              variant={copied ? 'default' : 'outline'}
              onClick={handleCopy}
              className="h-9 shrink-0 gap-1.5"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copier
                </>
              )}
            </Button>
          </div>

          <div className="flex items-center gap-2 pt-1 border-t border-border/60">
            <a
              href={mailtoHref}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 text-xs rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition"
            >
              <Mail className="w-3.5 h-3.5" />
              Envoyer par e-mail
            </a>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 text-xs rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Ouvrir le lien
            </a>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}