import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Wrench, LayoutGrid, Globe2, Settings, ArrowLeft, LogOut, Chrome } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

const NAV = [
  { to: '/maintenance', label: 'Tickets', icon: LayoutGrid, end: true },
  { to: '/maintenance/sites', label: 'Sites', icon: Globe2 },
  { to: '/maintenance/settings', label: 'Réglages', icon: Settings },
];

// URL de téléchargement de l'extension Chrome Upticket (zip généré + uploadé sur Base44).
const EXTENSION_DOWNLOAD_URL =
  'https://base44.app/api/apps/69ec6a4051a8e525c73474ab/files/mp/public/69ec6a4051a8e525c73474ab/ecec768e6_upticket-extension.zip';

export default function MaintenanceShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  return (
    <div className="maintenance-theme min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-border bg-card flex flex-col">
        <div className="px-5 py-5 border-b border-border">
          <Link to="/tools" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-primary">
              <Wrench className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight text-foreground">Pump up</div>
              <div className="text-[11px] text-muted-foreground">Maintenance</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-1">
          <button
            onClick={() => navigate('/tools')}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Retour aux outils
          </button>
          {user && (
            <div className="px-3 py-2 text-[11px] text-muted-foreground truncate">
              {user.full_name || user.email}
            </div>
          )}
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Se déconnecter
          </button>
          <a
            href={EXTENSION_DOWNLOAD_URL}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg text-xs border border-dashed border-primary/40 text-primary hover:bg-primary/10 transition"
          >
            <Chrome className="w-3.5 h-3.5" />
            <span className="flex-1">Extension Chrome</span>
            <span className="text-[10px] uppercase tracking-wider opacity-70">.zip</span>
          </a>
        </div>
      </aside>

      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}