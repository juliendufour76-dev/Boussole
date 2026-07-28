import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { MenuVertical } from '@/components/ui/menu-vertical';
import { useToast } from '@/components/ui/use-toast';
import UpSiteLogo from '@/components/UpSiteLogo';

const PUBLIC_FORM_URL = 'https://pump-dev.base44.app/maintenance/nouveau-ticket';

const TOOLS = [
  { label: 'Projet Web', href: '/webprojects' },
  { label: 'Maintenance Pump up', href: '/maintenance' },
  { label: 'Copier le formulaire public', onClick: 'copy-public-form' },
];

export default function Tools() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyPublicForm = async () => {
    try {
      await navigator.clipboard.writeText(PUBLIC_FORM_URL);
    } catch (_e) {
      // Fallback pour navigateurs sans Clipboard API
      const ta = document.createElement('textarea');
      ta.value = PUBLIC_FORM_URL;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    toast({ title: 'Lien copié', description: PUBLIC_FORM_URL });
    setTimeout(() => setCopied(false), 2000);
  };

  const tools = TOOLS.map((t) =>
    t.onClick === 'copy-public-form' ? { ...t, onClick: handleCopyPublicForm, label: copied ? 'Copié ✓' : t.label } : t
  );

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      navigate('/connexion', { replace: true });
    }
  }, [isAuthenticated, isLoadingAuth, navigate]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex items-center">
      <div className="w-full max-w-5xl mx-auto px-6">
        <div className="flex justify-center mb-16">
          <UpSiteLogo variant="full" size="lg" nameClassName="!text-white" />
        </div>
        <MenuVertical menuItems={tools} textColor="#ffffff" />
      </div>
    </div>
  );
}