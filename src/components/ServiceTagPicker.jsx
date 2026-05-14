import React from 'react';
import { SERVICE_TAGS, SERVICE_TAG_KEYS } from '@/lib/serviceTags';
import { Check } from 'lucide-react';

/**
 * Sélecteur de taxonomie de service unique (radio-style).
 * Utilisé pour les projets, qui n'ont qu'un seul tag à la fois.
 * Si allowClear, un second clic sur le tag actif le retire.
 */
export default function ServiceTagPicker({
  value,
  onChange,
  size = 'md',
  allowClear = true,
  className = '',
}) {
  const sizes = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  };
  const cls = sizes[size] || sizes.md;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {SERVICE_TAG_KEYS.map((key) => {
        const cfg = SERVICE_TAGS[key];
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange?.(allowClear && active ? null : key)}
            className={`${cls} font-medium rounded-full inline-flex items-center gap-1 transition-all border`}
            style={{
              background: active ? cfg.bg : 'transparent',
              color: active ? cfg.fg : 'rgba(0,0,0,0.55)',
              borderColor: active ? cfg.ring : 'rgba(0,0,0,0.15)',
            }}
          >
            {active && <Check className="w-3 h-3" />}
            {cfg.label}
          </button>
        );
      })}
    </div>
  );
}