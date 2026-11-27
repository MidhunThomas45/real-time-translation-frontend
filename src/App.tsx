import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { AuthPage } from '@/pages/AuthPage';
import { BentoVoiceStudioPage } from '@/pages/BentoVoiceStudioPage';
import { GlossaryPage } from '@/pages/GlossaryPage';
import { LiveSessionPage } from '@/pages/LiveSessionPage';
import { SessionsDashboardPage } from '@/pages/SessionsDashboardPage';
import { SharedSessionViewPage } from '@/pages/SharedSessionViewPage';
import { VoicesStudioPage } from '@/pages/VoicesStudioPage';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function RequireAuth({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const location = useLocation();

  useEffect(() => {
    if (!token) return;
    authService
      .getMe()
      .then((freshUser) => setUser(freshUser))
      .catch(() => logout());
  }, [token, setUser, logout]);

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

export function App() {
  const theme = useWorkspaceStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<AuthPage initialMode="login" />} />
          <Route path="/signup" element={<AuthPage initialMode="signup" />} />

          {/* Public Shared Session Link Viewer */}
          <Route element={<AppShell />}>
            <Route path="/s/:shareId" element={<SharedSessionViewPage />} />
          </Route>

          {/* Authenticated Workspace Routes */}
          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<BentoVoiceStudioPage />} />
            <Route path="sessions" element={<SessionsDashboardPage />} />
            <Route path="sessions/:sessionId" element={<LiveSessionPage />} />
            <Route path="voices" element={<VoicesStudioPage />} />
            <Route path="glossary" element={<GlossaryPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="bottom-right" theme={theme} richColors closeButton />
    </QueryClientProvider>
  );
}

export default App;
