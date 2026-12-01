import React from 'react';
import { Orbit, LayoutGrid } from 'lucide-react';

const OPTIONS = [
  { value: 'map', label: 'Carte 3D', icon: Orbit },
  { value: 'list', label: 'Liste', icon: LayoutGrid },
];

export default function ViewToggle({ value, onChange }) {
  return (
    <div className="ml-auto inline-flex rounded-full bg-card border border-border/60 p-1" role="tablist">
      {OPTIONS.map(({ value: v, label, icon: Icon }) => (
        <button
          key={v}
          role="tab"
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition ${
            value === v ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Icon className="w-3.5 h-3.5" /> {label}
        </button>
      ))}
    </div>
  );
}