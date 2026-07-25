import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/lib/useTheme';

export default function ThemeToggle() {
  const { isDark, toggle } = useTheme();

  return (
    <Button
      onClick={toggle}
      variant="ghost"
      size="icon"
      className="rounded-full text-foreground hover:bg-muted"
      title={isDark ? 'Passer en thème clair' : 'Passer en thème sombre'}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}