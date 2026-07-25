import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { MenuVertical } from '@/components/ui/menu-vertical';

const TOOLS = [
  { label: 'Projet Web', href: '/webprojects' },
  { label: 'Maintenance Pump up', href: '/maintenance' },
];

export default function Tools() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoadingAuth } = useAuth();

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
        <MenuVertical menuItems={TOOLS} textColor="#ffffff" />
      </div>
    </div>
  );
}