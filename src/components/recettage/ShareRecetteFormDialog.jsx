import React, { useState } from 'react';
import { Copy, Check, Link2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

// Partage du lien public du formulaire de recettage : /maintenance/nouveau-recettage?site=<token>.
export default function ShareRecetteFormDialog({ open, onOpenChange, sites = [] }) {
  const [copied, setCopied] = useState(null);
  const shareable = sites.filter((s) => s.access_token);

  const linkFor = (site) =>
    `${window.location.origin}/maintenance/nouveau-recettage?site=${site.access_token}`;

  const copy = async (site) => {
    await navigator.clipboard.writeText(linkFor(site));
    setCopied(site.id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Partager le formulaire de recettage</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          Le lien est public : votre contact ouvre le formulaire sans compte et signale ses points
          de recettage sur le site choisi. Le navigateur et l'appareil sont détectés
          automatiquement — il n'a rien à remplir.
        </p>
        {shareable.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Aucun site n'a de lien client actif. Générez d'abord un lien dans l'annuaire des sites.
          </p>
        ) : (
          <div className="space-y-2">
            {shareable.map((site) => (
              <div
                key={site.id}
                className="flex items-center gap-3 rounded-xl border border-border/60 p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-foreground truncate">{site.name}</div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                    <Link2 className="w-3 h-3 shrink-0" />
                    <span className="truncate font-mono">{linkFor(site)}</span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copy(site)}
                  className="gap-1.5 shrink-0"
                >
                  {copied === site.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copié
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copier
                    </>
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}