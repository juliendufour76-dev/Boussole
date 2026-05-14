import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, useLocation, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import RoleGate from '@/components/RoleGate';
import ClientAccess from '@/pages/ClientAccess';
import ClientPortal from '@/pages/ClientPortal';
import Tools from '@/pages/Tools';
import WebProjects from '@/pages/WebProjects';
import Clients from '@/pages/Clients';
import Products from '@/pages/Products';
import MaintenanceTickets from '@/pages/MaintenanceTickets';
import MaintenanceSites from '@/pages/MaintenanceSites';
import MaintenanceSettings from '@/pages/MaintenanceSettings';
import MaintenancePublicForm from '@/pages/MaintenancePublicForm';
import MaintenanceClientAccess from '@/pages/MaintenanceClientAccess';
import MaintenanceClientPortal from '@/pages/MaintenanceClientPortal';
import MaintenanceTicketLink from '@/pages/MaintenanceTicketLink';

// Public routes — accessible without Base44 auth (clients use magic link e-mail).
const PUBLIC_PATHS = new Set([
  '/',
  '/portail',
  '/connexion',
  '/maintenance/acces',
  '/maintenance/client',
  '/maintenance/nouveau-ticket',
  '/maintenance/ticket',
]);

// Rôles équipe ayant accès aux Projets Web (Boussole)
const PROJECT_TEAM_ROLES = ['developpeur', 'manager', 'traffic_manager'];
// Rôles équipe ayant accès au module Maintenance
const MAINTENANCE_TEAM_ROLES = ['developpeur', 'manager'];

/**
 * Wrapper qui protège les pages internes (équipe).
 * - Affiche le loader pendant la vérification d'auth.
 * - Redirige vers /connexion si non authentifié.
 * - Affiche l'écran d'erreur si l'utilisateur n'est pas enregistré.
 * - Vérifie le rôle (admin = full, developpeur = accès demandé).
 */
const TeamRoute = ({ children, allow = ['developpeur'] }) => {
  const { isLoadingAuth, isAuthenticated, authError } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ background: '#efe8e0' }}>
        <div
          className="w-8 h-8 border-2 rounded-full animate-spin"
          style={{ borderColor: 'rgba(10, 33, 38, 0.15)', borderTopColor: '#f85126' }}
        />
      </div>
    );
  }

  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/connexion" replace />;
  }

  return <RoleGate allow={allow}>{children}</RoleGate>;
};

const AuthenticatedApp = () => {
  const { isLoadingPublicSettings } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking app public settings
  if (isLoadingPublicSettings) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ background: '#efe8e0' }}>
        <div
          className="w-8 h-8 border-2 rounded-full animate-spin"
          style={{ borderColor: 'rgba(10, 33, 38, 0.15)', borderTopColor: '#f85126' }}
        />
      </div>
    );
  }

  return (
    <Routes>
      {/* Public routes — no auth required */}
      <Route path="/" element={<ClientAccess />} />
      {/* /connexion redirige vers / (point d'entrée unique). Conservé pour les anciens liens d'invitation. */}
      <Route path="/connexion" element={<Navigate to="/" replace />} />
      <Route path="/portail" element={<ClientPortal />} />
      <Route path="/maintenance/acces" element={<MaintenanceClientAccess />} />
      <Route path="/maintenance/client" element={<MaintenanceClientPortal />} />
      <Route path="/maintenance/nouveau-ticket" element={<MaintenancePublicForm />} />
      <Route path="/maintenance/ticket" element={<MaintenanceTicketLink />} />

      {/* Team routes — admin (full) + manager/traffic_manager/developpeur selon le module */}
      <Route
        path="/tools"
        element={
          <TeamRoute allow={PROJECT_TEAM_ROLES}>
            <Tools />
          </TeamRoute>
        }
      />
      <Route
        path="/webprojects"
        element={
          <TeamRoute allow={PROJECT_TEAM_ROLES}>
            <WebProjects />
          </TeamRoute>
        }
      />
      <Route
        path="/clients"
        element={
          <TeamRoute allow={PROJECT_TEAM_ROLES}>
            <Clients />
          </TeamRoute>
        }
      />
      <Route
        path="/products"
        element={
          <TeamRoute allow={PROJECT_TEAM_ROLES}>
            <Products />
          </TeamRoute>
        }
      />
      {/* Backward compatibility — old /projects URL redirects to /tools */}
      <Route path="/projects" element={<Navigate to="/tools" replace />} />
      <Route
        path="/maintenance"
        element={
          <TeamRoute allow={MAINTENANCE_TEAM_ROLES}>
            <MaintenanceTickets />
          </TeamRoute>
        }
      />
      <Route
        path="/maintenance/sites"
        element={
          <TeamRoute allow={MAINTENANCE_TEAM_ROLES}>
            <MaintenanceSites />
          </TeamRoute>
        }
      />
      <Route
        path="/maintenance/settings"
        element={
          <TeamRoute allow={MAINTENANCE_TEAM_ROLES}>
            <MaintenanceSettings />
          </TeamRoute>
        }
      />

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App