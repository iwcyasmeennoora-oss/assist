import { AlertBanner } from './AlertBanner';
import { useAuth } from '../../context/AuthContext';

export function WorkspaceStatusBanner() {
  const { user, isDemoMode, schemaReady, workspace } = useAuth();

  if (isDemoMode || !user) return null;

  if (!schemaReady) {
    return (
      <AlertBanner
        variant="warning"
        title="Supabase tables not yet created"
        message="Run the SQL script in supabase/schema.sql inside your Supabase Dashboard SQL Editor, then refresh to enable live workspace persistence. Showing preview data for now."
      />
    );
  }

  if (!workspace) {
    return (
      <AlertBanner
        variant="info"
        title="Workspace setup pending"
        message="Complete the 3-step onboarding flow to create your live Supabase workspace and persist changes."
      />
    );
  }

  return null;
}
