import React, { useState } from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { THEME_DEFAULTS } from '@/lib/theme';

const SWATCHES = [
  '#A8B5A0', '#D4A574', '#7C9885', '#C97D60',
  '#5C7A89', '#B08D6F', '#2C2C2C', '#F8F5EF',
];

function ColorRow({ label, hint, value, fallback, onChange }) {
  const current = value || fallback;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-sm font-medium text-foreground">{label}</div>
          <div className="text-[11px] text-muted-foreground">{hint}</div>
        </div>
        <div className="font-mono text-[11px] text-muted-foreground uppercase">{current}</div>
      </div>
      <div className="flex items-center gap-2">
        <label
          className="relative w-9 h-9 rounded-lg border border-border overflow-hidden cursor-pointer shrink-0"
          style={{ background: current }}
        >
          <input
            type="color"
            value={current}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {SWATCHES.map((s) => (
            <button
              key={s}
              onClick={() => onChange(s)}
              className="w-5 h-5 rounded-full border border-border hover:scale-110 transition-transform"
              style={{ background: s }}
              aria-label={`Choisir ${s}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ThemeEditor({ theme = {}, onChange }) {
  const [open, setOpen] = useState(false);
  const t = theme || {};

  const update = (key, val) => {
    onChange?.({ ...t, [key]: val });
  };

  const reset = () => {
    onChange?.({});
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition px-3 py-1.5 rounded-full hover:bg-muted"
          title="Personnaliser les couleurs"
        >
          <Palette className="w-3.5 h-3.5" />
          Couleurs
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-serif text-base text-foreground">Thème du portail</div>
            <div className="text-[11px] text-muted-foreground">
              Visible par tous les visiteurs du projet.
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={reset} className="text-xs gap-1">
            <RotateCcw className="w-3 h-3" /> Réinitialiser
          </Button>
        </div>
        <div className="space-y-5">
          <ColorRow
            label="Accent"
            hint="Boutons, points, barres de progression"
            value={t.accent}
            fallback={THEME_DEFAULTS.accent}
            onChange={(v) => update('accent', v)}
          />
          <ColorRow
            label="Arrière-plan"
            hint="Fond général du portail"
            value={t.background}
            fallback={THEME_DEFAULTS.background}
            onChange={(v) => update('background', v)}
          />
          <ColorRow
            label="Texte"
            hint="Titres et libellés principaux"
            value={t.foreground}
            fallback={THEME_DEFAULTS.foreground}
            onChange={(v) => update('foreground', v)}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}