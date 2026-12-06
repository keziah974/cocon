import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { AuthProvider } from './auth/AuthProvider';
import { RedirectIfAuthenticated, RequireAdmin, RequireAuth } from './auth/guards';
import { AppShell } from './components/layout/AppShell';
import { Spinner } from './components/ui';
import { ApiError } from './lib/api';
import { ReloadPrompt } from './pwa/ReloadPrompt';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';

// Découpage du code : les écrans secondaires sont chargés à la demande.
const lazyPage = <K extends string>(loader: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));
const DashboardPage = lazyPage(() => import('./features/dashboard/DashboardPage'), 'DashboardPage');
const ExpensesPage = lazyPage(() => import('./features/expenses/ExpensesPage'), 'ExpensesPage');
const EnergyPage = lazyPage(() => import('./features/energy/EnergyPage'), 'EnergyPage');
const ProfilePage = lazyPage(() => import('./features/profile/ProfilePage'), 'ProfilePage');
const AdminPage = lazyPage(() => import('./features/admin/AdminPage'), 'AdminPage');
const OnboardingPage = lazyPage(() => import('./features/onboarding/OnboardingPage'), 'OnboardingPage');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AuthProvider>
            <Suspense fallback={<Spinner />}>
              <Routes>
                <Route element={<RedirectIfAuthenticated />}>
                  <Route path="/connexion" element={<LoginPage />} />
                  <Route path="/inscription" element={<RegisterPage />} />
                  <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
                </Route>
                <Route path="/reinitialiser" element={<ResetPasswordPage />} />
                <Route element={<RequireAuth />}>
                  <Route path="/bienvenue" element={<OnboardingPage />} />
                  <Route element={<AppShell />}>
                    <Route index element={<DashboardPage />} />
                    <Route path="/depenses" element={<ExpensesPage />} />
                    <Route path="/energie" element={<EnergyPage />} />
                    <Route path="/profil" element={<ProfilePage />} />
                    <Route element={<RequireAdmin />}>
                      <Route path="/admin" element={<AdminPage />} />
                    </Route>
                  </Route>
                </Route>
                <Route path="*" element={<LoginPage />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
        <Toaster position="top-center" richColors closeButton toastOptions={{ className: 'font-sans' }} />
        <ReloadPrompt />
      </MotionConfig>
    </QueryClientProvider>
  );
}
