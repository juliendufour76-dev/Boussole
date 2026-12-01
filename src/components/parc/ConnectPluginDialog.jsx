import React, { useState } from 'react';
import { Loader2, KeyRound, Download, Copy, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { makeZip } from '@/lib/zip';
import { buildPluginPhp } from '@/lib/wpPluginSource';

const STEPS = [
  'Générez la clé de connexion (affichée une seule fois).',
  'Téléchargez le plugin préconfiguré avec cette clé.',
  'WordPress › Extensions › Ajouter › Téléverser, puis activez « UpSite Monitor ».',
  'La première remontée arrive en quelques instants, puis toutes les heures.',
];

export default function ConnectPluginDialog({ site, monitor, onClose, onConnected }) {
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    if (monitor && !confirm("Régénérer la clé déconnectera l'installation actuelle tant que la nouvelle clé n'est pas saisie. Continuer ?")) return;
    setLoading(true);
    setError('');
    const res = await base44.functions.invoke('generateMonitoringKey', { site_id: site.id }).catch((e) => ({ data: { error: e?.response?.data?.error || e.message } }));
    setLoading(false);
    if (!res.data?.key) return setError(res.data?.error || 'Génération impossible');
    setKey(res.data.key);
    onConnected(res.data.monitor);
  };

  const download = () => {
    const blob = makeZip([{ name: 'upsite-monitor/upsite-monitor.php', content: buildPluginPhp(key) }]);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'upsite-monitor.zip';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(key);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg rounded-3xl">
        <DialogTitle className="text-xl">Connecter {site.name}</DialogTitle>
        <ol className="mt-2 space-y-2 text-sm text-muted-foreground list-decimal pl-5">
          {STEPS.map((s) => <li key={s}>{s}</li>)}
        </ol>
        {key ? (
          <div className="mt-4 rounded-2xl bg-muted p-3">
            <div className="text-[11px] uppercase tracking-[0.15em] text-muted-foreground mb-1">Clé de connexion</div>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs break-all font-mono text-foreground">{key}</code>
              <Button size="icon" variant="ghost" onClick={copy} aria-label="Copier la clé">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        ) : (
          <Button onClick={generate} disabled={loading} className="mt-4 rounded-full gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            {monitor ? 'Régénérer la clé' : 'Générer la clé'}
          </Button>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button onClick={download} variant={key ? 'default' : 'outline'} className="rounded-full gap-2">
          <Download className="w-4 h-4" /> {key ? 'Télécharger le plugin préconfiguré' : 'Télécharger le plugin (clé à saisir dans WordPress)'}
        </Button>
      </DialogContent>
    </Dialog>
  );
}