import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Mail, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';

/**
 * Modal that previews an HTML e-mail rendered by a backend function.
 * The function must return { subject, html, to? } in its data payload.
 */
export default function EmailPreviewDialog({
  open,
  onOpenChange,
  functionName,
  payload = {},
  title = 'Prévisualisation de l\'e-mail',
  description,
}) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    setData(null);
    base44.functions
      .invoke(functionName, payload)
      .then((res) => {
        const d = res?.data || {};
        if (d.success === false || d.error) {
          setError(d.error || 'Erreur inconnue');
        } else {
          setData(d);
        }
      })
      .catch((e) => setError(e?.message || 'Erreur réseau'))
      .finally(() => setLoading(false));
  }, [open, functionName]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-start justify-between gap-4">
          <div>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-4 h-4" /> {title}
            </DialogTitle>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            )}
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {data && (
          <div className="px-6 py-3 border-b border-border bg-muted/40 text-xs space-y-1">
            {data.to && (
              <div>
                <span className="text-muted-foreground">À :</span>{' '}
                <span className="font-mono">{data.to}</span>
              </div>
            )}
            {data.subject && (
              <div>
                <span className="text-muted-foreground">Sujet :</span>{' '}
                <span className="font-medium">{data.subject}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex-1 overflow-auto bg-[#efe8e0]">
          {loading && (
            <div className="h-full min-h-[400px] flex items-center justify-center text-sm text-muted-foreground gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Génération de l'aperçu…
            </div>
          )}
          {error && (
            <div className="p-6 text-sm text-destructive">Erreur : {error}</div>
          )}
          {!loading && !error && data?.html && (
            <iframe
              title="Aperçu e-mail"
              srcDoc={data.html}
              sandbox=""
              className="w-full min-h-[600px] bg-transparent"
              style={{ height: '70vh' }}
            />
          )}
        </div>

        <div className="px-6 py-3 border-t border-border flex justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fermer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}