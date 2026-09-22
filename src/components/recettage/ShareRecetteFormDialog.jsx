import React, { useMemo, useState, useEffect } from 'react';
import { Copy, Check, Link2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Partage du lien public du formulaire de recettage : on sélectionne le site à mettre
// en recettage, puis on copie le lien /maintenance/nouveau-recettage?site=<token>.
export default function ShareRecetteFormDialog({ open, onOpenChange, sites = [] }) {
  const [siteId, setSiteId] = useState(null);
  const [copied, setCopied] = useState(false);

  const shareable = useMemo(() => sites.filter((s) => s.access_token), [sites]);
  const site = shareable.find((s) => s.id === siteId) || null;

  useEffect(() => {
    if (open) {
      // Pré-sélectionne le 1er site partageable (ou conserve le choix précédent s'il est valide)
      if (!site || !shareable.some((s) => s.id === site.id)) {
        setSiteId(shareable[0]?.id || null);
      }
      setCopied(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shareable]);

  const link = site
    ? `${window.location.origin}/maintenance/nouveau-recettage?site=${site.access_token}`
    : '';

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Mettre un site en recettage</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          Sélectionnez le site à mettre en recettage, puis partagez le lien à votre contact : il
          ouvre le formulaire sans compte et signale ses points. Son navigateur et son appareil
          sont détectés automatiquement — il n'a rien à remplir.
        </p>

        {shareable.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Aucun site n'a de lien client actif. Générez d'abord un lien dans l'annuaire des sites.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <Select value={siteId} onValueChange={(v) => { setSiteId(v); setCopied(false); }}>
              <SelectTrigger>
                <SelectValue placeholder="Choisir un site à mettre en recettage" />
              </SelectTrigger>
              <SelectContent>
                {shareable.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {site && (
              <div className="flex items-center gap-3 rounded-xl border border-border/60 p-3 mt-1 bg-card">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                    <Link2 className="w-3 h-3 shrink-0" />
                    <span className="truncate font-mono">{link}</span>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={copy} className="gap-1.5 shrink-0">
                  {copied ? (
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
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}