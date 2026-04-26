import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// --- Color conversion helpers ---
function hexToRgb(hex) {
  const h = (hex || '').replace('#', '');
  if (h.length !== 6) return { r: 255, g: 255, b: 255 };
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}
function rgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}
function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}

export default function AdvancedColorPicker({ value, onChange, label }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value || '#ffffff');
  const [hsv, setHsv] = useState(() => {
    const { r, g, b } = hexToRgb(value || '#ffffff');
    return rgbToHsv(r, g, b);
  });

  // Sync when popover opens with the latest value
  useEffect(() => {
    if (open) {
      const v = value || '#ffffff';
      setDraft(v);
      const { r, g, b } = hexToRgb(v);
      setHsv(rgbToHsv(r, g, b));
    }
  }, [open, value]);

  const rgb = useMemo(() => hsvToRgb(hsv.h, hsv.s, hsv.v), [hsv]);
  const hex = useMemo(() => rgbToHex(rgb.r, rgb.g, rgb.b), [rgb]);

  // Keep draft in sync with hsv
  useEffect(() => {
    setDraft(hex);
  }, [hex]);

  const setFromHex = (val) => {
    const clean = val.startsWith('#') ? val : `#${val}`;
    setDraft(clean);
    if (/^#[0-9a-fA-F]{6}$/.test(clean)) {
      const { r, g, b } = hexToRgb(clean);
      setHsv(rgbToHsv(r, g, b));
    }
  };
  const setFromRgb = (key, val) => {
    const num = Math.max(0, Math.min(255, parseInt(val, 10) || 0));
    const next = { ...rgb, [key]: num };
    setHsv(rgbToHsv(next.r, next.g, next.b));
  };

  // --- Saturation/Value square interaction ---
  const squareRef = useRef(null);
  const draggingSquare = useRef(false);
  const updateFromSquare = (e) => {
    const rect = squareRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setHsv((cur) => ({ ...cur, s: x / rect.width, v: 1 - y / rect.height }));
  };
  // --- Hue slider interaction ---
  const hueRef = useRef(null);
  const draggingHue = useRef(false);
  const updateFromHue = (e) => {
    const rect = hueRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    setHsv((cur) => ({ ...cur, h: (x / rect.width) * 360 }));
  };

  useEffect(() => {
    const move = (e) => {
      if (draggingSquare.current) updateFromSquare(e);
      if (draggingHue.current) updateFromHue(e);
    };
    const up = () => {
      draggingSquare.current = false;
      draggingHue.current = false;
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  const confirm = () => {
    onChange?.(hex);
    setOpen(false);
  };
  const cancel = () => setOpen(false);

  const hueColor = `hsl(${hsv.h}, 100%, 50%)`;
  const cursorX = hsv.s * 100;
  const cursorY = (1 - hsv.v) * 100;
  const huePos = (hsv.h / 360) * 100;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="w-9 h-9 rounded-lg border border-border overflow-hidden cursor-pointer shrink-0 hover:scale-105 transition-transform"
          style={{ background: value || '#ffffff' }}
          aria-label={label || 'Choisir une couleur'}
        />
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-3" align="start" onClick={(e) => e.stopPropagation()}>
        {/* Saturation/Value square */}
        <div
          ref={squareRef}
          className="relative w-full h-40 rounded-md cursor-crosshair select-none overflow-hidden"
          style={{ background: hueColor }}
          onMouseDown={(e) => {
            draggingSquare.current = true;
            updateFromSquare(e);
          }}
        >
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to right, #fff, transparent)' }}
          />
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to top, #000, transparent)' }}
          />
          <div
            className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow pointer-events-none"
            style={{
              left: `calc(${cursorX}% - 7px)`,
              top: `calc(${cursorY}% - 7px)`,
              boxShadow: '0 0 0 1px rgba(0,0,0,0.3)',
            }}
          />
        </div>

        {/* Hue slider */}
        <div className="mt-3 flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-full border border-border shrink-0"
            style={{ background: hex }}
          />
          <div
            ref={hueRef}
            className="relative flex-1 h-3 rounded-full cursor-pointer select-none"
            style={{
              background:
                'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)',
            }}
            onMouseDown={(e) => {
              draggingHue.current = true;
              updateFromHue(e);
            }}
          >
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow pointer-events-none"
              style={{
                left: `calc(${huePos}% - 7px)`,
                boxShadow: '0 0 0 1px rgba(0,0,0,0.3)',
              }}
            />
          </div>
        </div>

        {/* Hex + RGB inputs */}
        <div className="grid grid-cols-4 gap-2 mt-3">
          <div className="col-span-1">
            <div className="text-[10px] text-muted-foreground mb-1">Hex</div>
            <Input
              value={draft}
              onChange={(e) => setFromHex(e.target.value)}
              className="h-8 text-xs font-mono px-2"
            />
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground mb-1">R</div>
            <Input
              type="number"
              min="0"
              max="255"
              value={Math.round(rgb.r)}
              onChange={(e) => setFromRgb('r', e.target.value)}
              className="h-8 text-xs px-2"
            />
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground mb-1">G</div>
            <Input
              type="number"
              min="0"
              max="255"
              value={Math.round(rgb.g)}
              onChange={(e) => setFromRgb('g', e.target.value)}
              className="h-8 text-xs px-2"
            />
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground mb-1">B</div>
            <Input
              type="number"
              min="0"
              max="255"
              value={Math.round(rgb.b)}
              onChange={(e) => setFromRgb('b', e.target.value)}
              className="h-8 text-xs px-2"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" size="sm" onClick={cancel}>
            Annuler
          </Button>
          <Button size="sm" onClick={confirm}>
            OK
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}