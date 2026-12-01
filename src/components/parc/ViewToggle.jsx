import React from 'react';
import { Orbit, Rows3 } from 'lucide-react';

const OPTIONS = [
  { value: 'map', label: 'Carte', icon: Orbit },
  { value: 'list', label: 'Liste', icon: Rows3 },
];

export default function ViewToggle({ value, onChange }) {
  return (
    <div className="ml-auto flex h-9 rounded-[10px] bg-muted p-0.5" role="tablist">
      {OPTIONS.map(({ value: v, label, icon: Icon }) => (
        <button
          key={v}
          role="tab"
          aria-selected={value === v}
          aria-label={label}
          onClick={() => onChange(v)}
          className={`flex items-center gap-1.5 px-3 rounded-[8px] text-[13px] border transition-colors ${
            value === v ? 'bg-card border-border text-foreground font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Icon className="w-3.5 h-3.5" /> <span className="hidden lg:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}