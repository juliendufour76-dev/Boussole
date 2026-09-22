import React, { useMemo, useState, useEffect } from 'react';
import { Copy, Check, Link2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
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
// Le lien affiché est raccourci (chemin seul) — la copie envoie l'URL complète.
export default function ShareRecetteFormDialog({ open, onOpenChange, sites = [] }) {
  const [siteId, setSiteId] = useState(null);
  const [copied, setCopied] = useState(false);

  const shareable = useMemo(() => sites.filter((s) => s.access_token), [sites]);
  const site = shareable.find((s) => s.id === siteId) || null;

  useEffect(() => {
    if (open) {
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
  const shortLink = site ? `/nouveau-recettage?site=${site.access_token}` : '';

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-5 gap-3">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-base">Mettre un site en recettage</DialogTitle>
          <DialogDescription className="text-xs">
            Sélectionnez le site, puis partagez le lien : votre contact signale ses points sans
            compte, appareil et navigateur détectés automatiquement.
          </DialogDescription>
        </DialogHeader>

        {shareable.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            Aucun site n'a de lien client actif. Générez-en un dans l'annuaire des sites.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <Select
              value={siteId}
              onValueChange={(v) => {
                setSiteId(v);
                setCopied(false);
              }}
            >
              <SelectTrigger aria-label="Site à mettre en recettage">
                <SelectValue placeholder="Choisir un site" />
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
              <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/50 p-2.5">
                <Link2 className="w-3.5 h-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span
                  className="min-w-0 flex-1 text-xs font-mono text-muted-foreground truncate"
                  title={link}
                >
                  …{shortLink}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copy}
                  className="gap-1.5 shrink-0 h-7"
                  aria-label={`Copier le lien de recettage de ${site.name}`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" /> Copié
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Copier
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