import React, { useEffect, useState } from 'react';
import { Chrome, Copy, RefreshCw, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

function generateKey() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return 'upm_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Carte de gestion de la clé API personnelle pour l'extension Chrome.
 * La clé est stockée sur le User courant (champ extension_api_key).
 */
export default function ExtensionApiKeyCard() {
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    base44.auth.me().then((u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  const handleGenerate = async () => {
    const key = generateKey();
    const updated = await base44.auth.updateMe({ extension_api_key: key });
    setUser(updated);
    setRevealed(true);
    toast({ title: 'Nouvelle clé API générée' });
  };

  const handleCopy = async () => {
    if (!user?.extension_api_key) return;
    await navigator.clipboard.writeText(user.extension_api_key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return null;

  const hasKey = !!user?.extension_api_key;
  const displayKey = revealed
    ? user.extension_api_key
    : hasKey
    ? user.extension_api_key.slice(0, 8) + '••••••••••••••••••••••••'
    : '';

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-4 mb-6">
      <div className="flex items-center gap-2 text-foreground font-medium">
        <Chrome className="w-4 h-4" /> Upticket — Extension Chrome Gmail
      </div>
      <p className="text-xs text-muted-foreground">
        Installez l'extension <strong>Upticket</strong> puis collez votre clé API personnelle dans
        ses réglages. Elle permet de transformer un e-mail Gmail en ticket de maintenance en deux
        clics. Les tickets créés vous seront automatiquement assignés.
      </p>

      {hasKey ? (
        <>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Votre clé API</label>
            <div className="flex items-center gap-2 mt-1">
              <Input
                readOnly
                value={displayKey}
                onFocus={() => setRevealed(true)}
                className="h-10 font-mono text-xs"
              />
              <Button onClick={handleCopy} variant="outline" size="sm" className="gap-2 shrink-0">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copié' : 'Copier'}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Ne partagez jamais cette clé. Régénérez-la si vous pensez qu'elle a fuité — l'ancienne
              cessera immédiatement de fonctionner.
            </p>
          </div>
          <Button onClick={handleGenerate} variant="outline" size="sm" className="gap-2">
            <RefreshCw className="w-3.5 h-3.5" /> Régénérer la clé
          </Button>
        </>
      ) : (
        <Button onClick={handleGenerate} className="gap-2">
          <Chrome className="w-4 h-4" /> Générer ma clé API
        </Button>
      )}
    </div>
  );
}