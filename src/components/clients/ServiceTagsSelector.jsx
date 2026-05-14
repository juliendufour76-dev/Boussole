import React from 'react';
import { SERVICE_TAGS, SERVICE_TAG_KEYS } from '@/lib/serviceTags';
import { Check, Plus } from 'lucide-react';

/**
 * Sélecteur de taxonomies de service (SEO / Data / SEA / Dev).
 * Mode éditable (toggle au clic) ou lecture seule (affichage compact).
 */
export default function ServiceTagsSelector({ value = [], onChange, readOnly = false, size = 'md' }) {
  const tags = Array.isArray(value) ? value : [];

  const toggle = (key) => {
    if (readOnly) return;
    const next = tags.includes(key) ? tags.filter((t) => t !== key) : [...tags, key];
    onChange?.(next);
  };

  const sizes = {
    sm: { px: 'px-2', py: 'py-0.5', text: 'text-[10px]' },
    md: { px: 'px-2.5', py: 'py-1', text: 'text-xs' },
    lg: { px: 'px-3', py: 'py-1.5', text: 'text-sm' },
  };
  const s = sizes[size] || sizes.md;

  if (readOnly) {
    if (tags.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((key) => {
          const cfg = SERVICE_TAGS[key];
          if (!cfg) return null;
          return (
            <span
              key={key}
              className={`${s.px} ${s.py} ${s.text} font-medium rounded-full`}
              style={{ background: cfg.bg, color: cfg.fg }}
            >
              {cfg.label}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {SERVICE_TAG_KEYS.map((key) => {
        const cfg = SERVICE_TAGS[key];
        const active = tags.includes(key);
        return (
          <button
            key={key}
            type="button"
            onClick={() => toggle(key)}
            className={`${s.px} ${s.py} ${s.text} font-medium rounded-full inline-flex items-center gap-1 transition-all border`}
            style={{
              background: active ? cfg.bg : 'transparent',
              color: active ? cfg.fg : 'rgba(0,0,0,0.55)',
              borderColor: active ? cfg.ring : 'rgba(0,0,0,0.15)',
            }}
          >
            {active ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
            {cfg.label}
          </button>
        );
      })}
    </div>
  );
}