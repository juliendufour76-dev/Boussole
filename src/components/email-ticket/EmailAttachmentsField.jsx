import React from 'react';
import { Paperclip, Loader2, CheckCircle2, AlertCircle, X, Upload } from 'lucide-react';
import { Label } from '@/components/ui/label';

// Liste des pièces jointes reprises du mail avec leur état d'envoi + ajout manuel.
export default function EmailAttachmentsField({ items, onAdd, onRemove }) {
  return (
    <div className="space-y-2">
      <Label>Pièces jointes</Label>
      {items.length === 0 && <p className="text-xs text-muted-foreground">Aucune pièce jointe dans ce mail.</p>}
      <div className="space-y-1.5">
        {items.map((i) => (
          <div key={i.key} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
            <Paperclip className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="truncate flex-1">{i.name}</span>
            {i.status === 'uploading' && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
            {i.status === 'done' && <CheckCircle2 className="w-4 h-4 text-success" />}
            {i.status === 'error' && (
              <span className="flex items-center gap-1 text-xs text-destructive"><AlertCircle className="w-3.5 h-3.5" />{i.error}</span>
            )}
            <button type="button" onClick={() => onRemove(i.key)} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      <label className="inline-flex items-center gap-2 text-xs text-primary cursor-pointer hover:underline">
        <Upload className="w-3.5 h-3.5" /> Ajouter un fichier
        <input type="file" multiple className="hidden" onChange={(e) => { onAdd(Array.from(e.target.files)); e.target.value = ''; }} />
      </label>
    </div>
  );
}