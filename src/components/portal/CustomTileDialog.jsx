import React, { useEffect, useState } from 'react';
import { Link2, StickyNote } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

const ICON_OPTIONS = [
  'Link2', 'BookOpen', 'Folder', 'Globe', 'Sparkles', 'Star',
  'Zap', 'Briefcase', 'Image', 'Video', 'Music', 'MessageCircle',
  'TrendingUp', 'CalendarRange', 'FileText', 'HelpCircle', 'StickyNote',
];

const SYSTEM_TYPES = ['progress', 'key_dates', 'documents', 'resources', 'faq'];

function makeId() {
  return `tile_${Math.random().toString(36).slice(2, 9)}`;
}

export default function CustomTileDialog({ open, onClose, onSubmit, tile }) {
  const editing = !!tile;
  const isSystem = editing && SYSTEM_TYPES.includes(tile.type);
  const supportsUrl = isSystem ? tile.type === 'progress' : true;

  const [step, setStep] = useState('choose'); // 'choose' | 'form'
  const [type, setType] = useState('link');
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [content, setContent] = useState('');
  const [icon, setIcon] = useState('Link2');
  const [displayInline, setDisplayInline] = useState(false);
  const [mockupUrl, setMockupUrl] = useState('');
  const [showMockupButton, setShowMockupButton] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setStep('form');
      setType(tile.type || 'link');
      setLabel(tile.label || '');
      setUrl(tile.url || '');
      setContent(tile.content || '');
      setIcon(tile.icon || (tile.type === 'note' ? 'StickyNote' : 'Link2'));
      setDisplayInline(!!tile.display_inline);
      setMockupUrl(tile.mockup_url || '');
      setShowMockupButton(!!tile.show_mockup_button);
    } else {
      setStep('choose');
      setType('link');
      setLabel('');
      setUrl('');
      setContent('');
      setIcon('Link2');
      setDisplayInline(false);
      setMockupUrl('');
      setShowMockupButton(false);
    }
  }, [open, editing, tile]);

  const choose = (t) => {
    setType(t);
    setIcon(t === 'note' ? 'StickyNote' : 'Link2');
    setStep('form');
  };

  const submit = (e) => {
    e.preventDefault();
    if (!label.trim()) return;
    if (type === 'link' && !url.trim()) return;

    const patch = {
      ...(tile || {}),
      id: tile?.id || makeId(),
      type,
      label: label.trim(),
      icon,
      variant: tile?.variant || 'default',
    };

    if (type === 'link') {
      patch.url = url.trim();
      delete patch.content;
      delete patch.display_inline;
    } else if (type === 'note') {
      patch.content = content;
      patch.display_inline = displayInline;
      delete patch.url;
    } else if (isSystem) {
      // System tile: keep type, allow url + mockup for 'progress'
      if (type === 'progress') {
        patch.url = url.trim() || undefined;
        patch.mockup_url = mockupUrl.trim() || undefined;
        patch.show_mockup_button = showMockupButton;
      }
    }

    onSubmit(patch);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">
            {editing ? 'Modifier la tuile' : 'Ajouter une tuile'}
          </DialogTitle>
        </DialogHeader>

        {step === 'choose' && !editing ? (
          <div className="grid grid-cols-2 gap-3 py-2">
            <button
              onClick={() => choose('link')}
              className="flex flex-col items-start gap-2 p-4 rounded-xl border border-border hover:border-foreground/40 hover:bg-muted/50 transition text-left"
            >
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                <Link2 className="w-5 h-5 text-accent-foreground" />
              </div>
              <div className="font-medium text-foreground">Lien</div>
              <div className="text-xs text-muted-foreground">
                Drive, Figma, Notion, site web…
              </div>
            </button>
            <button
              onClick={() => choose('note')}
              className="flex flex-col items-start gap-2 p-4 rounded-xl border border-border hover:border-foreground/40 hover:bg-muted/50 transition text-left"
            >
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                <StickyNote className="w-5 h-5 text-accent-foreground" />
              </div>
              <div className="font-medium text-foreground">Note</div>
              <div className="text-xs text-muted-foreground">
                Texte libre affiché dans une fenêtre
              </div>
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 py-1">
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Titre
              </label>
              <Input
                autoFocus
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={type === 'link' ? 'Drive partagé' : 'Titre de la tuile'}
                className="mt-1.5"
                required
              />
            </div>

            {(type === 'link' || (isSystem && supportsUrl)) && (
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  {type === 'progress' ? 'Lien vers le site (optionnel)' : 'URL'}
                </label>
                <Input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…"
                  className="mt-1.5 font-mono text-sm"
                  required={type === 'link'}
                />
                {type === 'progress' && (
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Bouton « Voir le site » sur la tuile Avancement.
                  </p>
                )}
              </div>
            )}

            {type === 'progress' && (
              <>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Lien vers la maquette (Figma, etc.)
                  </label>
                  <Input
                    type="url"
                    value={mockupUrl}
                    onChange={(e) => setMockupUrl(e.target.value)}
                    placeholder="https://figma.com/…"
                    className="mt-1.5 font-mono text-sm"
                  />
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer p-3 rounded-lg border border-border hover:bg-muted/40 transition">
                  <input
                    type="checkbox"
                    checked={showMockupButton}
                    onChange={(e) => setShowMockupButton(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-foreground cursor-pointer"
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      Afficher le bouton « Maquette »
                    </span>
                    <span className="block text-[11px] text-muted-foreground mt-0.5">
                      Visible sur la tuile Avancement, à côté de « Voir le site ».
                    </span>
                  </span>
                </label>
              </>
            )}

            {type === 'note' && (
              <>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Contenu
                  </label>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Saisissez votre note (markdown supporté)…"
                    className="mt-1.5 min-h-[140px]"
                  />
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer p-3 rounded-lg border border-border hover:bg-muted/40 transition">
                  <input
                    type="checkbox"
                    checked={displayInline}
                    onChange={(e) => setDisplayInline(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-foreground cursor-pointer"
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      Afficher le contenu directement
                    </span>
                    <span className="block text-[11px] text-muted-foreground mt-0.5">
                      La note sera lisible sans cliquer.
                    </span>
                  </span>
                </label>
              </>
            )}

            {/* No icon picker for 'progress' (it has a custom design) */}
            {type !== 'progress' && (
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Icône
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ICON_OPTIONS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setIcon(name)}
                      className={`px-2 py-1 rounded-md border text-[11px] font-mono transition ${
                        icon === name
                          ? 'border-foreground bg-foreground text-background'
                          : 'border-border text-muted-foreground hover:border-foreground/40'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <DialogFooter className="gap-2">
              {!editing && (
                <Button type="button" variant="ghost" onClick={() => setStep('choose')}>
                  Retour
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={onClose}>
                Annuler
              </Button>
              <Button type="submit">{editing ? 'Enregistrer' : 'Ajouter la tuile'}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}