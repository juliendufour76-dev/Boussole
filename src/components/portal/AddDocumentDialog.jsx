import React, { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, FileText, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const PRESETS = [
  { value: 'quote', label: 'Devis' },
  { value: 'invoice', label: 'Facture' },
  { value: 'contract', label: 'Contrat' },
  { value: 'brief', label: 'Brief' },
  { value: 'other', label: 'Autre (catégorie personnalisée)' },
];

export default function AddDocumentDialog({ open, onOpenChange, projectId, onCreated }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('other');
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const reset = () => {
    setTitle('');
    setCategory('other');
    setCustomCategory('');
    setAmount('');
    setFile(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    const payload = {
      project_id: projectId,
      title: title.trim(),
      category,
      file_url,
      issue_date: new Date().toISOString().split('T')[0],
      status: 'sent',
    };
    if (category === 'other' && customCategory.trim()) {
      payload.custom_category = customCategory.trim();
    }
    if (amount && !isNaN(parseFloat(amount))) {
      payload.amount = parseFloat(amount);
    }
    const created = await base44.entities.Document.create(payload);
    setUploading(false);
    onCreated?.(created);
    reset();
    onOpenChange(false);
  };

  const showAmount = category === 'quote' || category === 'invoice';

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!uploading) onOpenChange(o); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-light">Ajouter un document</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Titre</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex. Cahier des charges v2"
              className="mt-1.5 h-10"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Catégorie</label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="mt-1.5 h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRESETS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {category === 'other' && (
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Catégorie personnalisée (optionnel)
              </label>
              <Input
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="ex. NDA, Charte graphique…"
                className="mt-1.5 h-10"
              />
            </div>
          )}

          {showAmount && (
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Montant (€)</label>
              <Input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="mt-1.5 h-10"
              />
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fichier</label>
            <input
              ref={fileRef}
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-1.5 w-full flex items-center gap-3 px-4 h-12 border border-dashed border-border rounded-lg hover:border-foreground/40 hover:bg-muted/30 transition text-left"
            >
              {file ? (
                <>
                  <FileText className="w-4 h-4 text-foreground" />
                  <span className="text-sm text-foreground truncate flex-1">{file.name}</span>
                  <span className="text-xs text-muted-foreground">Changer</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Sélectionner un fichier</span>
                </>
              )}
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={uploading}>
              Annuler
            </Button>
            <Button type="submit" disabled={uploading || !title.trim() || !file}>
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" /> Envoi…
                </>
              ) : (
                'Ajouter'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}