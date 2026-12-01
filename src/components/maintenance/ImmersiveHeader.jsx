import React, { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LogOut, Download } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

// Menu flottant en verre blanc contrasté, posé au-dessus de la carte 3D plein écran.
const ImmersiveHeader = forwardRef(function ImmersiveHeader(
  { navItems, pathname, user, isRecetteur, onTools, onLogout, extensionUrl, toolbar },
  ref
) {
  const isActive = (item) => (item.end ? pathname === item.to : pathname.startsWith(item.to));
  const tabs = navItems.map((item) => (
    <Link
      key={item.to}
      to={item.to}
      className={`relative py-1 text-sm font-medium whitespace-nowrap transition-colors ${
        isActive(item) ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      {item.label}
      {isActive(item) && <span className="absolute left-0 right-0 -bottom-[9px] h-0.5 rounded-full bg-primary" />}
    </Link>
  ));

  return (
    <header
      ref={ref}
      className="theme-light fixed top-4 inset-x-4 z-30 rounded-[20px] text-foreground bg-background/80 backdrop-blur-xl backdrop-saturate-150 border border-background/60 shadow-[0_10px_40px_rgba(2,4,12,0.45)] animate-shell-in"
    >
      <div className="h-14 px-5 flex items-center justify-between gap-6 border-b border-foreground/10">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />
          <span className="font-display text-[17px] font-semibold tracking-tight">UpSite</span>
          <span className="hidden md:inline text-[13px] text-muted-foreground truncate">{user?.full_name || user?.email}</span>
        </div>
        <nav className="hidden lg:flex items-center gap-7">{tabs}</nav>
        <div className="flex items-center gap-1">
          {!isRecetteur && (
            <a
              href={extensionUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Extension Chrome
            </a>
          )}
          {!isRecetteur && (
            <button onClick={onTools} className="inline-flex items-center gap-1.5 px-3 text-[13px] text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Outils
            </button>
          )}
          <ThemeToggle />
          <button
            onClick={onLogout}
            title="Se déconnecter"
            aria-label="Se déconnecter"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-foreground hover:bg-foreground/5 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
      <nav className="lg:hidden px-5 pt-3 pb-1 flex items-center gap-6 overflow-x-auto scrollbar-thin">{tabs}</nav>
      {toolbar && <div className="px-5 py-3 flex items-center gap-3 flex-wrap">{toolbar}</div>}
    </header>
  );
});

export default ImmersiveHeader;