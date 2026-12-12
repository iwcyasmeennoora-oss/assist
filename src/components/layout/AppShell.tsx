import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const { isAuthenticated, isDemoMode, isPasswordRecovery, authLoading } =
    useAuth();

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (!authLoading && isPasswordRecovery && !isDemoMode) {
    return <Navigate to="/login" replace />;
  }

  if (!authLoading && !isAuthenticated && !isDemoMode) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-slate-900">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="flex-1 min-w-0">
          {authLoading ? (
            <div
              className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4"
              role="status"
              aria-live="polite"
            >
              <div className="flex items-center gap-3 text-sm text-slate-500">
                <span
                  className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-teal-700 animate-spin"
                  aria-hidden="true"
                />
                <span>Loading workspace...</span>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
