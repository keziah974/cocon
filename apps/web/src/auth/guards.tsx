import { Navigate, Outlet, useLocation } from 'react-router';
import { Spinner } from '@/components/ui';
import { useAuth } from './AuthProvider';

/** Garde de navigation : l'autorisation réelle est toujours vérifiée par l'API. */
export function RequireAuth() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <Spinner />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  if (!user.onboardingDone && location.pathname !== '/bienvenue') return <Navigate to="/bienvenue" replace />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />;
}

export function RedirectIfAuthenticated() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <Spinner />;
  return user ? <Navigate to="/" replace /> : <Outlet />;
}
