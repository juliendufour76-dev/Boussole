import React from 'react';

/**
 * Logo UpSite — wrapper avec le logo Pump up.
 * Variante "mark" : juste le logo (carré).
 * Variante "full" : logo + nom "UpSite".
 */
const PUMPUP_LOGO_URL =
  'https://media.base44.com/images/public/69ec6a4051a8e525c73474ab/01b23e174_pumpup_logo_orange-1.png';

export default function UpSiteLogo({
  variant = 'full',
  size = 'md',
  className = '',
  nameClassName = '',
}) {
  const sizes = {
    sm: { box: 'w-8 h-8', img: 'w-5 h-5', name: 'text-sm' },
    md: { box: 'w-10 h-10', img: 'w-7 h-7', name: 'text-lg' },
    lg: { box: 'w-14 h-14', img: 'w-10 h-10', name: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div
        className={`${s.box} rounded-xl bg-white border border-border/40 flex items-center justify-center shrink-0 overflow-hidden`}
      >
        <img src={PUMPUP_LOGO_URL} alt="Pump up" className={`${s.img} object-contain`} />
      </div>
      {variant === 'full' && (
        <span className={`font-semibold tracking-tight text-foreground ${s.name} ${nameClassName}`}>
          UpSite
        </span>
      )}
    </div>
  );
}

export { PUMPUP_LOGO_URL };