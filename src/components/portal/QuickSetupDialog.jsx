import React, { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles, Upload, X, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import QuickSetupReview from './QuickSetupReview';

/**
 * Dialogue "Configuration rapide".
 *
 * - Étape 1 : l'utilisateur colle du texte et/ou ajoute des pièces jointes.
 * - Étape 2 : appel `extractProjectSetup`, retourne un plan structuré.
 * - Étape 3 : revue + cases à cocher (par catégorie), puis création des entités.
 *
 * Props :
 *  - open / onOpenChange
 *  - project : projet existant (null pour un nouveau projet)
 *  - onApplied(updates) : callback après application réussie
 */
export default function QuickSetupDialog({ open, onOpenChange, project, onApplied }) {
  const { toast } = useToast();
  const [step, setStep] = useState('input'); // input | review
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]); // [{ name, url }]
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [plan, setPlan] = useState(null);

  const reset = () => {
    setStep('input');
    setText('');
    setFiles([]);
    setPlan(null);
    setAnalyzing(false);
    setUploading(false);
  };

  const handleClose = (o) => {
    if (!o) reset();
    onOpenChange(o);
  };

  const handleFileChange = async (e) => {
    const fl = Array.from(e.target.files || []);
    if (fl.length === 0) return;
    setUploading(true);
    for (const file of fl) {
      const res = await base44.integrations.Core.UploadFile({ file });
      if (res?.file_url) setFiles((prev) => [...prev, { name: file.name, url: res.file_url }]);
    }
    setUploading(false);
    e.target.value = '';
  };

  const removeFile = (url) => setFiles((prev) => prev.filter((f) => f.url !== url));

  const analyze = async () => {
    if (!text.trim() && files.length === 0) return;
    setAnalyzing(true);
    const res = await base44.functions.invoke('extractProjectSetup', {
      text,
      file_urls: files.map((f) => f.url),
      project: project ? {
        name: project.name,
        client_name: project.client_name,
        description: project.description,
        start_date: project.start_date,
        delivery_date: project.delivery_date,
      } : null,
    });
    setAnalyzing(false);
    const data = res?.data;
    if (!data?.success || !data.plan) {
      toast({
        title: 'Analyse échouée',
        description: data?.error || 'Erreur inconnue',
        variant: 'destructive',
      });
      return;
    }
    setPlan(data.plan);
    setStep('review');
  };

  const handleApplied = (summary) => {
    handleClose(false);
    onApplied?.(summary);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        <div className="sticky top-0 z-10 bg-card border-b border-border px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <DialogTitle>Configuration rapide</DialogTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {step === 'input'
                  ? 'Collez du texte ou ajoutez des fichiers — l\'IA configurera le projet.'
                  : 'Vérifiez ce qui sera ajouté à votre projet.'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {step === 'input' ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  Texte (cahier des charges, brief, liste de tâches…)
                </label>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={`Exemples :\n— Refonte du site en WordPress, livraison fin juin.\n— Tâches : maquettes (Julie), intégration (Karim), recette client.\n— Kickoff le 15 mai, présentation maquettes le 30 mai.\n— Lien Figma : https://figma.com/…`}
                  className="mt-1 min-h-[200px] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  Pièces jointes (PDF, images, documents)
                </label>
                <div className="mt-1 space-y-2">
                  {files.map((f) => (
                    <div
                      key={f.url}
                      className="flex items-center gap-2 p-2 rounded-md bg-muted text-sm"
                    >
                      <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span className="flex-1 truncate">{f.name}</span>
                      <button
                        onClick={() => removeFile(f.url)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <label className="flex items-center justify-center gap-2 p-3 rounded-md border border-dashed border-border hover:border-primary/40 hover:bg-muted/40 cursor-pointer text-sm text-muted-foreground transition">
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Upload en cours…
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" /> Ajouter un fichier
                      </>
                    )}
                    <input
                      type="file"
                      multiple
                      onChange={handleFileChange}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-md bg-muted/60 p-3 text-[11px] text-muted-foreground flex gap-2">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>
                  L'IA proposera tâches, dates clés, ressources, membres et tuiles. Vous pourrez
                  tout vérifier avant application.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => handleClose(false)}>
                  Annuler
                </Button>
                <Button
                  onClick={analyze}
                  disabled={analyzing || (!text.trim() && files.length === 0)}
                  className="gap-2"
                >
                  {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {analyzing ? 'Analyse en cours…' : 'Analyser'}
                </Button>
              </div>
            </div>
          ) : (
            <QuickSetupReview
              plan={plan}
              project={project}
              onBack={() => setStep('input')}
              onApplied={handleApplied}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}