import { useEffect, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card';
import { FormField, SelectInput, TextInput } from '../components/ui/FormField';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { WorkspaceStatusBanner } from '../components/ui/WorkspaceStatusBanner';
import { useAuth } from '../context/AuthContext';
import {
  getWorkspaceStatusCounts,
  updateWorkspaceSettings,
} from '../services/workspaceService';

const DEFAULTS = {
  workspaceName: 'VIRELEO Assist',
  supportEmail: 'support@vireleo.com',
  language: 'en',
  businessHours: '24_7',
};

export function SettingsPage() {
  const {
    user,
    workspace,
    workspaceRole,
    isDemoMode,
    isLiveWorkspace,
    updateProfile,
    refreshWorkspace,
  } = useAuth();
  const canManageSettings =
    isDemoMode || (isLiveWorkspace && workspaceRole === 'Admin');

  const [workspaceName, setWorkspaceName] = useState(DEFAULTS.workspaceName);
  const [supportEmail, setSupportEmail] = useState(DEFAULTS.supportEmail);
  const [language, setLanguage] = useState(DEFAULTS.language);
  const [businessHours, setBusinessHours] = useState(DEFAULTS.businessHours);
  const [counts, setCounts] = useState({
    connectedIntegrations: 2,
    teamCount: 3,
  });
  const [isSaving, setIsSaving] = useState(false);

  const [profileFullName, setProfileFullName] = useState(user?.fullName ?? '');
  const [profileCompanyName, setProfileCompanyName] = useState(
    user?.companyName ?? ''
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    variant: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setProfileFullName(user?.fullName ?? '');
    setProfileCompanyName(user?.companyName ?? '');
    setProfileFeedback(null);
  }, [user?.id, user?.fullName, user?.companyName, isLiveWorkspace]);

  useEffect(() => {
    if (!isLiveWorkspace || !workspace) {
      setWorkspaceName(DEFAULTS.workspaceName);
      setSupportEmail(DEFAULTS.supportEmail);
      setLanguage(DEFAULTS.language);
      setBusinessHours(DEFAULTS.businessHours);
      setCounts({ connectedIntegrations: 2, teamCount: 3 });
      setFeedback(null);
      return;
    }

    setWorkspaceName(workspace.name);
    setSupportEmail(workspace.supportEmail);
    setLanguage(workspace.defaultLanguage);
    setBusinessHours(workspace.businessHours);

    let cancelled = false;
    getWorkspaceStatusCounts(workspace.id).then((res) => {
      if (!cancelled) setCounts(res);
    });

    return () => {
      cancelled = true;
    };
  }, [isLiveWorkspace, workspace]);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canManageSettings) return;
    if (!workspaceName.trim()) {
      setFeedback({
        variant: 'error',
        message: 'Workspace name cannot be empty.',
      });
      return;
    }

    if (!supportEmail.trim() || !supportEmail.includes('@')) {
      setFeedback({
        variant: 'error',
        message: 'Please enter a valid support email address.',
      });
      return;
    }

    if (isLiveWorkspace && workspace?.id) {
      setIsSaving(true);
      try {
        const res = await updateWorkspaceSettings(workspace.id, {
          name: workspaceName,
          supportEmail,
          defaultLanguage: language,
          businessHours,
        });
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
        await refreshWorkspace();
        setFeedback({
          variant: 'success',
          message: 'Workspace preferences saved to your Supabase workspace.',
        });
      } finally {
        setIsSaving(false);
      }
      return;
    }

    setFeedback({
      variant: 'success',
      message: 'Workspace preferences saved in local frontend preview.',
    });
  };

  const handleReset = () => {
    if (!canManageSettings) return;
    setWorkspaceName(workspace?.name ?? DEFAULTS.workspaceName);
    setSupportEmail(workspace?.supportEmail ?? DEFAULTS.supportEmail);
    setLanguage(DEFAULTS.language);
    setBusinessHours(DEFAULTS.businessHours);
    setFeedback({
      variant: 'warning',
      message: 'Preferences restored to default values.',
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!profileFullName.trim()) {
      setProfileFeedback({
        variant: 'error',
        message: 'Full name cannot be empty.',
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await updateProfile({
        fullName: profileFullName,
        companyName: profileCompanyName,
      });
      if (!res.ok) {
        setProfileFeedback({
          variant: 'error',
          message: res.error ?? 'Unable to update your profile.',
        });
        return;
      }
      setProfileFeedback({
        variant: 'success',
        message: isDemoMode
          ? 'Profile details updated in demo preview.'
          : 'Your account profile was updated.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <PageContainer
      title="Settings"
      description="Manage workspace identity, support routing defaults, and account preferences."
      action={
        canManageSettings ? (
          <Button
            variant="primary"
            size="md"
            disabled={isSaving}
            leadingIcon={<Check className="w-4 h-4" aria-hidden="true" />}
            onClick={() => handleSave()}
          >
            {isSaving ? 'Saving...' : 'Save Preferences'}
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <WorkspaceStatusBanner />

        {feedback ? (
          <AlertBanner
            variant={feedback.variant}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : !isLiveWorkspace ? (
          <AlertBanner
            variant="warning"
            title="Frontend preview mode"
            message="Sign in with a registered workspace account to save preferences directly to Supabase."
          />
        ) : !canManageSettings ? (
          <AlertBanner
            variant="info"
            title="Workspace settings are read-only"
            message={`Your ${workspaceRole ?? 'current'} role can view workspace settings and update your own account profile below. Only workspace Admins can modify workspace preferences.`}
          />
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <Card>
              <CardHeader className="mb-5 pb-4 border-b border-slate-100">
                <CardTitle>Workspace preferences</CardTitle>
                <CardDescription>
                  General details displayed across customer chats and email notifications.
                </CardDescription>
              </CardHeader>

              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    id="settings-workspace-name"
                    label="Workspace name"
                    required
                    error={!workspaceName.trim() ? 'Workspace name is required.' : undefined}
                  >
                    <TextInput
                      id="settings-workspace-name"
                      value={workspaceName}
                      disabled={!canManageSettings}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                    />
                  </FormField>

                  <FormField
                    id="settings-support-email"
                    label="Support email"
                    required
                    error={
                      !supportEmail.includes('@')
                        ? 'Enter a valid email address.'
                        : undefined
                    }
                  >
                    <TextInput
                      id="settings-support-email"
                      type="email"
                      value={supportEmail}
                      disabled={!canManageSettings}
                      onChange={(e) => setSupportEmail(e.target.value)}
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField id="settings-language" label="Default language">
                    <SelectInput
                      id="settings-language"
                      value={language}
                      disabled={!canManageSettings}
                      onChange={(e) => setLanguage(e.target.value)}
                    >
                      <option value="en">English (US)</option>
                      <option value="en-gb">English (UK)</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                    </SelectInput>
                  </FormField>

                  <FormField id="settings-hours" label="Team coverage hours">
                    <SelectInput
                      id="settings-hours"
                      value={businessHours}
                      disabled={!canManageSettings}
                      onChange={(e) => setBusinessHours(e.target.value)}
                    >
                      <option value="24_7">24/7 AI + Business Hours Team</option>
                      <option value="weekdays">Mon–Fri, 9:00 AM – 6:00 PM</option>
                      <option value="ai_only">Automated Assistant Only</option>
                    </SelectInput>
                  </FormField>
                </div>

                {canManageSettings ? (
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                    <Button
                      variant="ghost"
                      size="sm"
                      leadingIcon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
                      onClick={handleReset}
                    >
                      Reset Defaults
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                      {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                ) : null}
              </form>
            </Card>

            <Card>
              <CardHeader className="mb-5 pb-4 border-b border-slate-100">
                <CardTitle>Account profile</CardTitle>
                <CardDescription>
                  Update your personal name and company details for your own account.
                </CardDescription>
              </CardHeader>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                {profileFeedback ? (
                  <AlertBanner
                    variant={profileFeedback.variant}
                    message={profileFeedback.message}
                    onDismiss={() => setProfileFeedback(null)}
                  />
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    id="profile-full-name"
                    label="Full name"
                    required
                    error={
                      !profileFullName.trim()
                        ? 'Full name is required.'
                        : undefined
                    }
                  >
                    <TextInput
                      id="profile-full-name"
                      value={profileFullName}
                      disabled={!user || isSavingProfile}
                      onChange={(e) => setProfileFullName(e.target.value)}
                      placeholder="Alex Mercer"
                    />
                  </FormField>

                  <FormField id="profile-company-name" label="Company name">
                    <TextInput
                      id="profile-company-name"
                      value={profileCompanyName}
                      disabled={!user || isSavingProfile}
                      onChange={(e) => setProfileCompanyName(e.target.value)}
                      placeholder="Acme Corp"
                    />
                  </FormField>
                </div>

                <FormField
                  id="profile-email"
                  label="Account email"
                  hint="Managed by your sign-in account."
                >
                  <TextInput
                    id="profile-email"
                    type="email"
                    value={user?.email ?? ''}
                    disabled
                  />
                </FormField>

                <div className="pt-2 flex items-center justify-end border-t border-slate-100">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={!user || isSavingProfile}
                  >
                    {isSavingProfile ? 'Saving...' : 'Save Profile'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          <Card className="lg:col-span-4 space-y-4">
            <CardHeader>
              <CardTitle>Workspace status</CardTitle>
              <CardDescription>
                Current environment and plan configuration.
              </CardDescription>
            </CardHeader>

            <div className="space-y-3 pt-2 border-t border-slate-100 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Environment</span>
                <StatusIndicator
                  variant="active"
                  label={isLiveWorkspace ? 'Supabase Live' : 'Preview Mode'}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Active channels</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {counts.connectedIntegrations} connected
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Team seats</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {counts.teamCount} of 10 used
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
