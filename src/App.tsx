/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ChatbotPage } from './pages/ChatbotPage';
import { ConversationsPage } from './pages/ConversationsPage';
import { DashboardPage } from './pages/DashboardPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { KnowledgeBasePage } from './pages/KnowledgeBasePage';
import { LandingPage } from './pages/LandingPage';
import { LeadsPage } from './pages/LeadsPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignupPage } from './pages/SignupPage';
import { TeamPage } from './pages/TeamPage';

function RecoveryNavigationGuard({ children }: { children: React.ReactNode }) {
  const { isDemoMode, isPasswordRecovery, authLoading } = useAuth();
  const { pathname } = useLocation();

  if (!authLoading && isPasswordRecovery && !isDemoMode && pathname !== '/login') {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <RecoveryNavigationGuard>
          <Routes>
            {/* Public & Onboarding Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            {/* Workspace Routes (preserved unchanged) */}
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/chatbot" element={<ChatbotPage />} />
              <Route path="/conversations" element={<ConversationsPage />} />
              <Route path="/leads" element={<LeadsPage />} />
              <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/integrations" element={<IntegrationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </RecoveryNavigationGuard>
      </BrowserRouter>
    </AuthProvider>
  );
}
