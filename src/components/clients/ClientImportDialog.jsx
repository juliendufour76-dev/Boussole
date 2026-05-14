import React, { useState } from 'react';
import { Loader2, Upload, FileText, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';

const ACCEPTED = '.docx,.doc,.txt,.csv,.pdf,.md,.rtf,application/pdf,text/plain,text/csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export default function ClientImportDialog({ open, onOpenChange, onExtracted }) {
  const [step, setStep] = useState('upload'); // 'upload' | 'processing' | 'error'
  const [error, setError] = useState(null);
  const [fileName, setFileName] = useState('');

  const reset = () => {
    setStep('upload');
    setError(null);
    setFileName('');
  };

  const handleFile = async (file) => {
    if (!file) return;
    setFileName(file.name);
    setError(null);
    setStep('processing');

    // 1) Upload du fichier
    const upload = await base44.integrations.Core.UploadFile({ file });
    if (!upload?.file_url) {
      setError('Impossible d\'uploader le fichier.');
      setStep('error');
      return;
    }

    // 2) Extraction LLM
    const res = await base44.functions.invoke('extractClientFromDocument', {
      file_url: upload.file_url,
    });

    const data = res?.data;
    if (!data?.success || !data?.data) {
      setError(data?.error || 'L\'extraction a échoué. Essayez un autre document.');
      setStep('error');
      return;
    }

    onExtracted?.(data.data);
    reset();
    onOpenChange(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Importer une fiche client
        </DialogTitle>
        <p className="text-xs text-muted-foreground -mt-1 mb-2">
          Déposez un document (docx, pdf, txt, csv, Google Doc exporté…). L'IA extrait les infos et pré-remplit le formulaire.
        </p>

        {step === 'upload' && (
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            className="flex flex-col items-center justify-center gap-2 p-8 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition"
          >
            <Upload className="w-6 h-6 text-muted-foreground" />
            <div className="text-sm font-medium text-foreground">
              Glissez un fichier ou cliquez
            </div>
            <div className="text-[11px] text-muted-foreground">
              .docx, .pdf, .txt, .csv, .md
            </div>
            <input
              type="file"
              accept={ACCEPTED}
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>
        )}

        {step === 'processing' && (
          <div className="flex flex-col items-center justify-center gap-3 p-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <div className="text-sm font-medium text-foreground">
              Analyse du document…
            </div>
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <FileText className="w-3 h-3" />
              {fileName}
            </div>
          </div>
        )}

        {step === 'error' && (
          <div className="space-y-3">
            <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="text-xs">{error}</div>
            </div>
            <Button onClick={reset} variant="outline" className="w-full">
              Réessayer
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}