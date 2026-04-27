import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ClientAccess from '@/pages/ClientAccess';
import ClientPortal from '@/pages/ClientPortal';
import TeamAccess from '@/pages/TeamAccess';
import Dashboard from '@/pages/Dashboard';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError } = useAuth();

  // Public client portal routes — no auth required
  const path = window.location.pathname;
  const isPublicClientRoute = path === '/' || path.startsWith('/portail');
  const isLoginRoute = path === '/connexion';

  if (isPublicClientRoute) {
    return (
      <Routes>
        <Route path="/" element={<ClientAccess />} />
        <Route path="/portail" element={<ClientPortal />} />
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    );
  }

  // Login route is always accessible
  if (isLoginRoute) {
    return (
      <Routes>
        <Route path="/connexion" element={<TeamAccess />} />
      </Routes>
    );
  }

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ background: '#efe8e0' }}>
        <div
          className="w-8 h-8 border-2 rounded-full animate-spin"
          style={{ borderColor: 'rgba(10, 33, 38, 0.15)', borderTopColor: '#f85126' }}
        />
      </div>
    );
  }

  // Handle authentication errors → redirect to our custom login page
  if (authError && authError.type !== 'user_not_registered') {
    window.location.replace('/connexion');
    return null;
  }

  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  // Authenticated team member routes
  return (
    <Routes>
      <Route path="/" element={<ClientAccess />} />
      <Route path="/projects" element={<Dashboard />} />
      <Route path="/portail" element={<ClientPortal />} />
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