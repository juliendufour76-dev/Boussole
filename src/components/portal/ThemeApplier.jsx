import { useEffect } from 'react';
import { hexToHslTokens } from '@/lib/theme';

// Applies a project's custom theme to CSS variables on the document root.
// Cleans up on unmount so the theme doesn't leak to other pages.
export default function ThemeApplier({ theme }) {
  useEffect(() => {
    const root = document.documentElement;
    const overrides = {};
    if (theme?.accent) overrides['--brand'] = hexToHslTokens(theme.accent);
    if (theme?.background) overrides['--background'] = hexToHslTokens(theme.background);
    if (theme?.foreground) overrides['--foreground'] = hexToHslTokens(theme.foreground);

    const previous = {};
    Object.entries(overrides).forEach(([key, value]) => {
      if (!value) return;
      previous[key] = root.style.getPropertyValue(key);
      root.style.setProperty(key, value);
    });

    return () => {
      Object.keys(overrides).forEach((key) => {
        if (previous[key]) root.style.setProperty(key, previous[key]);
        else root.style.removeProperty(key);
      });
    };
  }, [theme?.accent, theme?.background, theme?.foreground]);

  return null;
}