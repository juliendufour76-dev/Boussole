import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Wrench, Globe2, Settings, ArrowLeft, LogOut, Chrome, LayoutGrid, Puzzle, ClipboardCheck } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import ThemeToggle from '@/components/ThemeToggle';

const NAV = [
  { to: '/maintenance', label: 'Tickets', icon: LayoutGrid, end: true },
  { to: '/maintenance/recettage', label: 'Recettage', icon: ClipboardCheck },
  { to: '/maintenance/sites', label: 'Sites', icon: Globe2 },
  { to: '/maintenance/plugins', label: 'Plugins', icon: Puzzle },
  { to: '/maintenance/settings', label: 'Réglages', icon: Settings },
];

// URL de téléchargement de l'extension Chrome Upticket (zip généré + uploadé sur Base44).
const EXTENSION_DOWNLOAD_URL =
  'https://base44.app/api/apps/69ec6a4051a8e525c73474ab/files/mp/public/69ec6a4051a8e525c73474ab/95e5cc33d_upsite-gmail-extension.zip';

export default function MaintenanceShell({ children, wide = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isRecetteur = user?.role === 'recetteur';
  // Le rôle « recetteur » ne voit que l'onglet Recettage.
  const navItems = isRecetteur ? NAV.filter((i) => i.to === '/maintenance/recettage') : NAV;
  const mainContainer = wide ? 'mx-auto px-6 py-8' : 'max-w-6xl mx-auto px-6 py-10';

  return (
    <div className="min-h-screen bg-background">
      {/* Header — aligné sur la DA de /webprojects */}
      <header className="sticky top-0 z-30 border-b border-border/60 backdrop-blur bg-background/85">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-foreground">
              <Wrench className="w-4 h-4 text-primary" />
            </div>
            <div>
              <div className="text-lg font-semibold leading-tight text-foreground">
                UpSite
              </div>
              <div className="text-[11px] text-muted-foreground">
                {user?.full_name || user?.email}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isRecetteur && (
              <Button
                onClick={() => navigate('/tools')}
                variant="ghost"
                size="sm"
                className="gap-2 rounded-full text-foreground"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Outils
              </Button>
            )}
            <ThemeToggle />
            <Button
              onClick={() => logout()}
              variant="ghost"
              size="sm"
              className="gap-2 rounded-full text-foreground"
            >
              <LogOut className="w-3.5 h-3.5" /> Se déconnecter
            </Button>
          </div>
        </div>

        {/* Sous-barre de navigation */}
        <div className="max-w-6xl mx-auto px-6 pb-3 flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs transition ${
                  active
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {item.label}
              </Link>
            );
          })}
          {!isRecetteur && (
            <a
              href={EXTENSION_DOWNLOAD_URL}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border border-dashed border-primary/40 text-primary hover:bg-primary/10 transition"
            >
              <Chrome className="w-3.5 h-3.5" /> Extension Chrome
            </a>
          )}
        </div>
      </header>

      <main className={mainContainer}>{children}</main>
    </div>
  );
}