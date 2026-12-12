import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  completeWorkspaceOnboarding,
  fetchUserWorkspace,
  getUserProfile,
  updateUserProfile,
  type TeamRole,
  type WorkspaceOnboardingData,
  type WorkspaceRecord,
} from '../services/workspaceService';

export type { TeamRole, WorkspaceOnboardingData, WorkspaceRecord };

export interface AppUser {
  id: string;
  fullName: string;
  email: string;
  companyName: string;
}

export interface RegisterAccountPayload {
  fullName: string;
  email: string;
  companyName: string;
  password: string;
}

export interface AuthActionResult {
  ok: boolean;
  needsEmailConfirmation?: boolean;
  onboardingCompleted?: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AppUser | null;
  workspace: WorkspaceRecord | null;
  workspaceRole: TeamRole | null;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  isLiveWorkspace: boolean;
  isPasswordRecovery: boolean;
  authLoading: boolean;
  schemaReady: boolean;
  onboarding: WorkspaceOnboardingData;
  registerAccount: (payload: RegisterAccountPayload) => Promise<AuthActionResult>;
  signInWithCredentials: (
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<AuthActionResult>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updateRecoveredPassword: (
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  cancelPasswordRecovery: () => Promise<void>;
  signOut: () => Promise<void>;
  updateOnboarding: (patch: Partial<WorkspaceOnboardingData>) => void;
  completeOnboarding: (
    finalData: WorkspaceOnboardingData
  ) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (payload: {
    fullName: string;
    companyName: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  refreshWorkspace: () => Promise<void>;
}

export const DEMO_LOGIN_CREDENTIALS = {
  email: 'demo@vireleo.com',
  password: 'vireleo2026',
  fullName: 'Alex Mercer',
  companyName: 'Vireleo Demo Co.',
} as const;

const DEFAULT_ONBOARDING: WorkspaceOnboardingData = {
  workspaceName: 'VIRELEO Assist',
  industry: 'SaaS & Software',
  teamSize: '6-20',
  assistantName: 'VIRELEO Support Assistant',
  primaryGoal: 'both',
  welcomeGreeting:
    'Hello! Welcome to VIRELEO. How can I help you with our product or pricing today?',
  preloadFaqs: true,
  completed: false,
};

const PASSWORD_RECOVERY_STORAGE_KEY = 'vireleo_password_recovery_pending';
const PASSWORD_RECOVERY_SHARED_STORAGE_KEY = 'vireleo_password_recovery_shared';
const PASSWORD_RECOVERY_TTL_MS = 15 * 60 * 1000;

interface StoredRecoveryMarker {
  userId: string;
  expiresAt: number;
}

function parseStoredRecoveryMarker(
  raw: string | null
): StoredRecoveryMarker | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredRecoveryMarker>;
    if (
      typeof parsed.userId !== 'string' ||
      !parsed.userId ||
      typeof parsed.expiresAt !== 'number' ||
      !Number.isFinite(parsed.expiresAt)
    ) {
      return null;
    }
    return { userId: parsed.userId, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

function readSameTabRecoveryMarker(): StoredRecoveryMarker | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PASSWORD_RECOVERY_STORAGE_KEY);
    const parsed = parseStoredRecoveryMarker(raw);
    if (raw && !parsed) {
      window.sessionStorage.removeItem(PASSWORD_RECOVERY_STORAGE_KEY);
    }
    return parsed;
  } catch {
    return null;
  }
}

function readSharedRecoveryMarker(): StoredRecoveryMarker | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PASSWORD_RECOVERY_SHARED_STORAGE_KEY);
    const parsed = parseStoredRecoveryMarker(raw);
    if (raw && !parsed) {
      window.localStorage.removeItem(PASSWORD_RECOVERY_SHARED_STORAGE_KEY);
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSameTabRecoveryMarker(marker: StoredRecoveryMarker): void {
  if (typeof window === 'undefined' || !marker.userId) return;
  try {
    window.sessionStorage.setItem(
      PASSWORD_RECOVERY_STORAGE_KEY,
      JSON.stringify(marker)
    );
  } catch {
    // Ignore storage unavailability
  }
}

function writeRecoveryMarkers(userId: string, expiresAt?: number): void {
  if (typeof window === 'undefined' || !userId) return;
  const marker: StoredRecoveryMarker = {
    userId,
    expiresAt:
      typeof expiresAt === 'number' && Number.isFinite(expiresAt)
        ? expiresAt
        : Date.now() + PASSWORD_RECOVERY_TTL_MS,
  };
  writeSameTabRecoveryMarker(marker);
  try {
    window.localStorage.setItem(
      PASSWORD_RECOVERY_SHARED_STORAGE_KEY,
      JSON.stringify(marker)
    );
  } catch {
    // Ignore storage unavailability
  }
}

function clearSameTabRecoveryMarker(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PASSWORD_RECOVERY_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

function clearSharedRecoveryMarker(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PASSWORD_RECOVERY_SHARED_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

function clearRecoveryMarkers(): void {
  clearSameTabRecoveryMarker();
  clearSharedRecoveryMarker();
}

function resolveRecoveryMarkersForUser(
  userId: string
): { status: 'none' | 'expired' | 'valid'; marker?: StoredRecoveryMarker } {
  const sameTab = readSameTabRecoveryMarker();
  const shared = readSharedRecoveryMarker();

  if (sameTab && sameTab.userId !== userId) {
    clearSameTabRecoveryMarker();
  }
  if (shared && shared.userId !== userId) {
    clearSharedRecoveryMarker();
  }

  const matching = [sameTab, shared].filter(
    (item): item is StoredRecoveryMarker =>
      Boolean(item && item.userId === userId)
  );

  if (matching.length === 0) {
    return { status: 'none' };
  }

  const now = Date.now();
  if (matching.some((item) => item.expiresAt <= now)) {
    return { status: 'expired' };
  }

  const earliestExpiry = Math.min(...matching.map((item) => item.expiresAt));
  return {
    status: 'valid',
    marker: { userId, expiresAt: earliestExpiry },
  };
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapSupabaseUser(authUser: SupabaseUser): AppUser {
  const metadata = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    typeof metadata.full_name === 'string' && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : (authUser.email?.split('@')[0] ?? 'Workspace User');
  const companyName =
    typeof metadata.company_name === 'string' && metadata.company_name.trim()
      ? metadata.company_name.trim()
      : 'VIRELEO Assist';

  return {
    id: authUser.id,
    fullName,
    email: authUser.email ?? '',
    companyName,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceRecord | null>(null);
  const [workspaceRole, setWorkspaceRole] = useState<TeamRole | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [schemaReady, setSchemaReady] = useState(true);
  const [onboarding, setOnboarding] =
    useState<WorkspaceOnboardingData>(DEFAULT_ONBOARDING);

  const mountedRef = useRef(true);
  const isDemoModeRef = useRef(false);
  const isPasswordRecoveryRef = useRef(false);

  const setPasswordRecoveryState = useCallback(
    (next: boolean, recoveryUserId?: string, expiresAt?: number) => {
      isPasswordRecoveryRef.current = next;
      setIsPasswordRecovery(next);
      if (next && recoveryUserId) {
        writeRecoveryMarkers(recoveryUserId, expiresAt);
      } else if (!next) {
        clearRecoveryMarkers();
      }
    },
    []
  );

  const setDemoModeState = useCallback((next: boolean) => {
    isDemoModeRef.current = next;
    setIsDemoMode(next);
  }, []);

  const hydrateFromSupabaseUser = useCallback(
    async (authUser: SupabaseUser) => {
      const baseUser = mapSupabaseUser(authUser);
      const [workspaceResult, profileResult] = await Promise.all([
        fetchUserWorkspace(authUser.id, {
          email: authUser.email ?? '',
          emailConfirmed: Boolean(authUser.email_confirmed_at),
        }),
        getUserProfile(authUser.id),
      ]);
      if (!mountedRef.current) return workspaceResult;

      const mappedUser: AppUser = {
        ...baseUser,
        fullName:
          profileResult.profile?.fullName.trim() || baseUser.fullName,
        companyName:
          profileResult.profile?.companyName.trim() || baseUser.companyName,
        email: authUser.email ?? profileResult.profile?.email ?? baseUser.email,
      };

      setDemoModeState(false);
      setUser(mappedUser);

      if (workspaceResult.schemaMissing) {
        setSchemaReady(false);
        setWorkspace(null);
        setWorkspaceRole(null);
        setOnboarding((prev) => ({
          ...prev,
          workspaceName:
            mappedUser.companyName || DEFAULT_ONBOARDING.workspaceName,
        }));
        return workspaceResult;
      }

      if (workspaceResult.error) {
        setSchemaReady(true);
        setWorkspace(null);
        setWorkspaceRole(null);
        setOnboarding((prev) => ({
          ...prev,
          workspaceName:
            mappedUser.companyName || DEFAULT_ONBOARDING.workspaceName,
          completed: false,
        }));
        return workspaceResult;
      }

      setSchemaReady(true);
      setWorkspace(workspaceResult.workspace);
      setWorkspaceRole(workspaceResult.workspace ? workspaceResult.role : null);

      if (workspaceResult.workspace) {
        const ws = workspaceResult.workspace;
        setOnboarding((prev) => ({
          ...prev,
          workspaceName: ws.name,
          industry: ws.industry,
          teamSize: ws.teamSize,
          completed: ws.onboardingCompleted,
        }));
      } else {
        setOnboarding((prev) => ({
          ...prev,
          workspaceName:
            mappedUser.companyName || DEFAULT_ONBOARDING.workspaceName,
          completed: false,
        }));
      }

      return workspaceResult;
    },
    [setDemoModeState]
  );

  useEffect(() => {
    mountedRef.current = true;

    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return () => {
        mountedRef.current = false;
      };
    }

    const client = supabase;

    client.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mountedRef.current) return;
        if (error || !data.session?.user) {
          setPasswordRecoveryState(false);
          return;
        }

        const sessionUser = data.session.user;
        const resolution = resolveRecoveryMarkersForUser(sessionUser.id);

        if (resolution.status === 'expired') {
          // Do not allow an expired recovery session to silently become an ordinary session
          setPasswordRecoveryState(false);
          await client.auth.signOut().catch(() => undefined);
          return;
        }

        if (resolution.status === 'valid' && resolution.marker) {
          const { data: userData, error: userError } =
            await client.auth.getUser();
          if (!mountedRef.current) return;

          if (
            userError ||
            !userData.user ||
            userData.user.id !== sessionUser.id
          ) {
            setPasswordRecoveryState(false);
            await client.auth.signOut().catch(() => undefined);
            return;
          }

          setPasswordRecoveryState(
            true,
            sessionUser.id,
            resolution.marker.expiresAt
          );
          await hydrateFromSupabaseUser(userData.user);
          return;
        }

        await hydrateFromSupabaseUser(sessionUser);
      })
      .catch(() => {
        setPasswordRecoveryState(false);
      })
      .finally(() => {
        if (mountedRef.current) {
          setAuthLoading(false);
        }
      });

    const { data: authSubscription } = client.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!mountedRef.current) return;
        if (event === 'INITIAL_SESSION') return;

        if (event === 'PASSWORD_RECOVERY') {
          if (nextSession?.user) {
            setPasswordRecoveryState(true, nextSession.user.id);
            void hydrateFromSupabaseUser(nextSession.user);
          }
          return;
        }

        if (event === 'SIGNED_OUT' || !nextSession?.user) {
          setPasswordRecoveryState(false);
          if (!isDemoModeRef.current) {
            setUser(null);
            setWorkspace(null);
            setWorkspaceRole(null);
            setOnboarding(DEFAULT_ONBOARDING);
          }
          return;
        }

        void hydrateFromSupabaseUser(nextSession.user);
      }
    );

    const handleStorageChange = (event: StorageEvent) => {
      if (!mountedRef.current) return;
      if (
        event.key !== PASSWORD_RECOVERY_SHARED_STORAGE_KEY &&
        event.key !== null
      ) {
        return;
      }

      const rawValue =
        event.key === null
          ? (() => {
              const current = readSharedRecoveryMarker();
              return current ? JSON.stringify(current) : null;
            })()
          : event.newValue;

      if (!rawValue) {
        clearSameTabRecoveryMarker();
        isPasswordRecoveryRef.current = false;
        setIsPasswordRecovery(false);

        if (!isDemoModeRef.current) {
          void client.auth.getSession().then(({ data, error }) => {
            if (!mountedRef.current) return;
            if (error || !data.session?.user) {
              setUser(null);
              setWorkspace(null);
              setWorkspaceRole(null);
              setOnboarding(DEFAULT_ONBOARDING);
            }
          });
        }
        return;
      }

      const marker = parseStoredRecoveryMarker(rawValue);
      if (!marker || marker.expiresAt <= Date.now()) {
        setPasswordRecoveryState(false);
        if (!isDemoModeRef.current) {
          void client.auth.signOut().catch(() => undefined);
        }
        return;
      }

      if (isDemoModeRef.current) return;

      void (async () => {
        const [
          { data: sessionData, error: sessionError },
          { data: userData, error: userError },
        ] = await Promise.all([
          client.auth.getSession(),
          client.auth.getUser(),
        ]);

        if (!mountedRef.current) return;

        if (
          sessionError ||
          userError ||
          !sessionData.session?.user ||
          !userData.user ||
          sessionData.session.user.id !== marker.userId ||
          userData.user.id !== marker.userId
        ) {
          return;
        }

        writeSameTabRecoveryMarker(marker);
        isPasswordRecoveryRef.current = true;
        setIsPasswordRecovery(true);
        await hydrateFromSupabaseUser(userData.user);
      })();
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      mountedRef.current = false;
      authSubscription.subscription.unsubscribe();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [hydrateFromSupabaseUser, setPasswordRecoveryState]);

  const registerAccount = async (
    payload: RegisterAccountPayload
  ): Promise<AuthActionResult> => {
    const cleanFullName = payload.fullName.trim();
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanCompany = payload.companyName.trim();

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error:
          'Supabase authentication is not configured. Check your environment configuration.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: payload.password,
      options: {
        emailRedirectTo:
          typeof window !== 'undefined'
            ? `${window.location.origin}/login`
            : undefined,
        data: {
          full_name: cleanFullName,
          company_name: cleanCompany,
        },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (data.session?.user) {
      setPasswordRecoveryState(false);
      await hydrateFromSupabaseUser(data.session.user);
      return {
        ok: true,
        needsEmailConfirmation: false,
        onboardingCompleted: false,
      };
    }

    return {
      ok: true,
      needsEmailConfirmation: true,
      onboardingCompleted: false,
    };
  };

  const signInWithCredentials = async (
    email: string,
    password: string,
    _rememberMe: boolean
  ): Promise<AuthActionResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (
      normalizedEmail === DEMO_LOGIN_CREDENTIALS.email &&
      (password === DEMO_LOGIN_CREDENTIALS.password ||
        trimmedPassword === DEMO_LOGIN_CREDENTIALS.password)
    ) {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut().catch(() => undefined);
      }
      setPasswordRecoveryState(false);
      setDemoModeState(true);
      setWorkspace(null);
      setWorkspaceRole(null);
      setSchemaReady(true);
      setUser({
        id: 'demo-user',
        fullName: DEMO_LOGIN_CREDENTIALS.fullName,
        email: DEMO_LOGIN_CREDENTIALS.email,
        companyName: DEMO_LOGIN_CREDENTIALS.companyName,
      });
      setOnboarding({
        ...DEFAULT_ONBOARDING,
        workspaceName: DEMO_LOGIN_CREDENTIALS.companyName,
        completed: true,
      });
      return { ok: true, onboardingCompleted: true };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error:
          'Supabase is not configured. Use the Demo Account button to preview the workspace.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('email not confirmed')) {
        return {
          ok: false,
          error:
            'Please confirm your email address using the verification link sent to your inbox before signing in.',
        };
      }
      return { ok: false, error: error.message };
    }

    if (!data.user) {
      return { ok: false, error: 'Unable to sign in with those credentials.' };
    }

    setPasswordRecoveryState(false);
    const workspaceResult = await hydrateFromSupabaseUser(data.user);
    return {
      ok: true,
      onboardingCompleted: Boolean(workspaceResult.workspace?.onboardingCompleted),
    };
  };

  const requestPasswordReset = async (
    email: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error: 'Supabase authentication is not configured.',
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      {
        redirectTo:
          typeof window !== 'undefined'
            ? `${window.location.origin}/login`
            : undefined,
      }
    );

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const signOut = async () => {
    setPasswordRecoveryState(false);
    setDemoModeState(false);
    setUser(null);
    setWorkspace(null);
    setWorkspaceRole(null);
    setOnboarding(DEFAULT_ONBOARDING);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
  };

  const updateRecoveredPassword = async (
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error: 'Supabase authentication is not configured.',
      };
    }

    if (!isPasswordRecoveryRef.current || isDemoModeRef.current) {
      return {
        ok: false,
        error:
          'A valid password recovery session is required. Request a new password reset link.',
      };
    }

    if (newPassword.length < 8) {
      return {
        ok: false,
        error: 'Password must be at least 8 characters.',
      };
    }

    const [{ data: sessionData, error: sessionError }, { data: userData, error: userError }] =
      await Promise.all([
        supabase.auth.getSession(),
        supabase.auth.getUser(),
      ]);

    if (
      sessionError ||
      userError ||
      !sessionData.session?.user ||
      !userData.user ||
      sessionData.session.user.id !== userData.user.id
    ) {
      await signOut();
      return {
        ok: false,
        error:
          'Your recovery session has expired or is invalid. Request a new password reset link.',
      };
    }

    const markerResolution = resolveRecoveryMarkersForUser(userData.user.id);
    if (markerResolution.status === 'expired') {
      await signOut();
      return {
        ok: false,
        error:
          'Your recovery session has expired or is invalid. Request a new password reset link.',
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (
        error.status === 401 ||
        error.status === 403 ||
        msg.includes('session') ||
        msg.includes('expired') ||
        msg.includes('invalid token') ||
        msg.includes('jwt')
      ) {
        await signOut();
      }
      return { ok: false, error: error.message };
    }

    await signOut();
    return { ok: true };
  };

  const cancelPasswordRecovery = async () => {
    await signOut();
  };

  const updateOnboarding = (patch: Partial<WorkspaceOnboardingData>) => {
    setOnboarding((prev) => ({ ...prev, ...patch }));
  };

  const completeOnboarding = async (
    finalData: WorkspaceOnboardingData
  ): Promise<{ ok: boolean; error?: string }> => {
    const completedState: WorkspaceOnboardingData = {
      ...finalData,
      completed: true,
    };
    setOnboarding(completedState);

    if (isDemoMode || !user || !isSupabaseConfigured || !supabase) {
      return { ok: true };
    }

    const result = await completeWorkspaceOnboarding({
      userId: user.id,
      userEmail: user.email,
      userFullName: user.fullName,
      existingWorkspaceId: workspace?.id,
      data: completedState,
    });

    if (result.schemaMissing) {
      setSchemaReady(false);
      return { ok: true };
    }

    if (result.error) {
      return { ok: false, error: result.error };
    }

    setSchemaReady(true);
    setWorkspace(result.workspace);
    setWorkspaceRole(result.workspace ? result.role : null);
    return { ok: true };
  };

  const updateProfile = useCallback(
    async (payload: {
      fullName: string;
      companyName: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanFullName = payload.fullName.trim();
      const cleanCompanyName = payload.companyName.trim();

      if (!cleanFullName) {
        return { ok: false, error: 'Full name cannot be empty.' };
      }

      if (!user) {
        return {
          ok: false,
          error: 'You must be signed in to update your profile.',
        };
      }

      if (isDemoMode || !isSupabaseConfigured || !supabase || !schemaReady) {
        setUser((prev) =>
          prev
            ? {
                ...prev,
                fullName: cleanFullName,
                companyName: cleanCompanyName || prev.companyName,
              }
            : prev
        );
        return { ok: true };
      }

      const result = await updateUserProfile(user.id, {
        fullName: cleanFullName,
        companyName: cleanCompanyName,
      });

      if (result.error || !result.profile) {
        return {
          ok: false,
          error: result.error ?? 'Unable to update your profile.',
        };
      }

      const savedProfile = result.profile;
      setUser((prev) =>
        prev
          ? {
              ...prev,
              fullName: savedProfile.fullName || cleanFullName,
              companyName: savedProfile.companyName,
              email: savedProfile.email || prev.email,
            }
          : prev
      );
      return { ok: true };
    },
    [isDemoMode, schemaReady, user]
  );

  const refreshWorkspace = useCallback(async () => {
    if (!user || isDemoMode || !isSupabaseConfigured || !supabase) return;
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await hydrateFromSupabaseUser(data.user);
    }
  }, [hydrateFromSupabaseUser, isDemoMode, user]);

  const isLiveWorkspace = Boolean(
    !isDemoMode && user && workspace?.id && schemaReady
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        workspaceRole,
        isAuthenticated: Boolean(user),
        isDemoMode,
        isLiveWorkspace,
        isPasswordRecovery,
        authLoading,
        schemaReady,
        onboarding,
        registerAccount,
        signInWithCredentials,
        requestPasswordReset,
        updateRecoveredPassword,
        cancelPasswordRecovery,
        signOut,
        updateOnboarding,
        completeOnboarding,
        updateProfile,
        refreshWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
