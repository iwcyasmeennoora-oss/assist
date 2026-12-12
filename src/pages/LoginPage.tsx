import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormField, TextInput } from '../components/ui/FormField';
import { DEMO_LOGIN_CREDENTIALS, useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const navigate = useNavigate();
  const {
    user,
    isDemoMode,
    isPasswordRecovery,
    authLoading,
    signInWithCredentials,
    requestPasswordReset,
    updateRecoveredPassword,
    cancelPasswordRecovery,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const canRenderRecoveryForm = Boolean(
    isPasswordRecovery && user && !isDemoMode
  );

  // Surface expired/invalid recovery link errors redirected back by Supabase Auth without exposing tokens
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hashParams = new URLSearchParams(
      window.location.hash.replace(/^#/, '')
    );
    const searchParams = new URLSearchParams(window.location.search);
    const authError =
      hashParams.get('error_description') ??
      searchParams.get('error_description') ??
      hashParams.get('error') ??
      searchParams.get('error');

    if (authError && !isPasswordRecovery) {
      setFeedback({
        variant: 'error',
        message: authError.replace(/\+/g, ' '),
      });
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [isPasswordRecovery]);

  // Reset form state when entering a verified PASSWORD_RECOVERY session
  useEffect(() => {
    if (canRenderRecoveryForm) {
      if (
        typeof window !== 'undefined' &&
        (window.location.hash || window.location.search)
      ) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      setResetMode(false);
      setNewPassword('');
      setConfirmNewPassword('');
      setShowNewPassword(false);
      setShowConfirmNewPassword(false);
      setFeedback({
        variant: 'info',
        message: 'Recovery link verified. Choose a new password for your account.',
      });
    }
  }, [canRenderRecoveryForm]);

  const handleFillDemo = () => {
    setEmail(DEMO_LOGIN_CREDENTIALS.email);
    setPassword(DEMO_LOGIN_CREDENTIALS.password);
    setFeedback({
      variant: 'info',
      message: 'Demo credentials filled. Click Sign In to open the dashboard.',
    });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !EMAIL_PATTERN.test(email.trim())) {
      setFeedback({
        variant: 'error',
        message: 'Enter a valid work email address.',
      });
      return;
    }

    if (!password) {
      setFeedback({
        variant: 'error',
        message: 'Enter your password to sign in.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signInWithCredentials(email, password, rememberMe);
      if (!result.ok) {
        setFeedback({
          variant: 'error',
          message: result.error ?? 'Invalid email or password.',
        });
        return;
      }

      setFeedback(null);

      if (
        email.trim().toLowerCase() !== DEMO_LOGIN_CREDENTIALS.email &&
        !result.onboardingCompleted
      ) {
        navigate('/onboarding');
        return;
      }

      navigate('/dashboard');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim() || !EMAIL_PATTERN.test(resetEmail.trim())) {
      setFeedback({
        variant: 'error',
        message: 'Enter a valid email address to reset your password.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await requestPasswordReset(resetEmail);
      if (!result.ok) {
        setFeedback({
          variant: 'error',
          message:
            result.error ?? 'Unable to send password reset email right now.',
        });
        return;
      }

      setFeedback({
        variant: 'success',
        message: `Password reset instructions sent to ${resetEmail.trim()}. Check your inbox to continue.`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canRenderRecoveryForm) {
      setFeedback({
        variant: 'error',
        message:
          'A valid password recovery session is required. Request a new password reset link.',
      });
      return;
    }

    if (!newPassword) {
      setFeedback({
        variant: 'error',
        message: 'Enter a new password.',
      });
      return;
    }

    if (newPassword.length < 8) {
      setFeedback({
        variant: 'error',
        message: 'Password must be at least 8 characters.',
      });
      return;
    }

    if (!confirmNewPassword) {
      setFeedback({
        variant: 'error',
        message: 'Confirm your new password.',
      });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setFeedback({
        variant: 'error',
        message: 'Passwords do not match.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await updateRecoveredPassword(newPassword);
      if (!result.ok) {
        setFeedback({
          variant: 'error',
          message:
            result.error ?? 'Unable to update your password right now.',
        });
        return;
      }

      setNewPassword('');
      setConfirmNewPassword('');
      setPassword('');
      setResetMode(false);
      setFeedback({
        variant: 'success',
        message:
          'Your password has been updated. Sign in with your new password to continue.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelRecovery = async () => {
    setIsSubmitting(true);
    try {
      await cancelPasswordRecovery();
      setNewPassword('');
      setConfirmNewPassword('');
      setResetMode(false);
      setFeedback(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const pageTitle = canRenderRecoveryForm
    ? 'Set a new password'
    : resetMode
      ? 'Reset your password'
      : 'Sign in to VIRELEO Assist';

  const pageDescription = canRenderRecoveryForm
    ? 'Enter and confirm a new password to complete your account recovery.'
    : resetMode
      ? 'Enter your work email address to receive a password recovery link.'
      : 'Access your AI Chatbot, customer conversations, leads, and knowledge base.';

  return (
    <AuthLayout title={pageTitle} description={pageDescription}>
      <div className="space-y-5">
        {feedback ? (
          <AlertBanner
            variant={feedback.variant}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {authLoading ? (
          <Card>
            <div
              className="flex items-center justify-center gap-3 py-8 text-sm text-slate-500"
              role="status"
              aria-live="polite"
            >
              <span
                className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-teal-700 animate-spin"
                aria-hidden="true"
              />
              <span>Checking authentication status...</span>
            </div>
          </Card>
        ) : canRenderRecoveryForm ? (
          <Card>
            <form
              onSubmit={handlePasswordUpdateSubmit}
              noValidate
              className="space-y-4"
            >
              <FormField
                id="recovery-new-password"
                label="New password"
                required
                hint="Minimum 8 characters."
              >
                <div className="relative">
                  <TextInput
                    id="recovery-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (feedback?.variant === 'error') setFeedback(null);
                    }}
                    placeholder="Create a new password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </FormField>

              <FormField
                id="recovery-confirm-password"
                label="Confirm new password"
                required
              >
                <div className="relative">
                  <TextInput
                    id="recovery-confirm-password"
                    type={showConfirmNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => {
                      setConfirmNewPassword(e.target.value);
                      if (feedback?.variant === 'error') setFeedback(null);
                    }}
                    placeholder="Re-enter your new password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                    aria-label={
                      showConfirmNewPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showConfirmNewPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </FormField>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={isSubmitting}
                  leadingIcon={
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  }
                  onClick={handleCancelRecovery}
                >
                  Back to Sign In
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? 'Updating Password...' : 'Update Password'}
                </Button>
              </div>
            </form>
          </Card>
        ) : !resetMode ? (
          <>
            {/* Clearly labelled Demo Credentials Box */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <KeyRound
                    className="w-3.5 h-3.5 text-teal-700"
                    aria-hidden="true"
                  />
                  <span>Demo credentials (Frontend preview)</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-600">
                  <span>
                    Email:{' '}
                    <code className="font-mono text-slate-900 select-all">
                      {DEMO_LOGIN_CREDENTIALS.email}
                    </code>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Password:{' '}
                    <code className="font-mono text-slate-900 select-all">
                      {DEMO_LOGIN_CREDENTIALS.password}
                    </code>
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleFillDemo}
              >
                Use Demo Account
              </Button>
            </div>

            <Card>
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <FormField id="login-email" label="Work email" required>
                  <TextInput
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (feedback?.variant === 'error') setFeedback(null);
                    }}
                    placeholder="you@company.com"
                  />
                </FormField>

                <FormField id="login-password" label="Password" required>
                  <div className="relative">
                    <TextInput
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (feedback?.variant === 'error') setFeedback(null);
                      }}
                      placeholder="Enter your password"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </FormField>

                <div className="flex items-center justify-between gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 cursor-pointer"
                    />
                    <span>Remember me</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(true);
                      setResetEmail(email);
                      setFeedback(null);
                    }}
                    className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={isSubmitting}
                    className="w-full"
                    trailingIcon={
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    }
                  >
                    {isSubmitting ? 'Signing In...' : 'Sign In'}
                  </Button>
                </div>
              </form>
            </Card>
          </>
        ) : (
          <Card>
            <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
              <FormField id="reset-email" label="Work email" required>
                <TextInput
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@company.com"
                />
              </FormField>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  leadingIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
                  onClick={() => {
                    setResetMode(false);
                    setFeedback(null);
                  }}
                >
                  Back to Sign In
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? 'Sending...' : 'Send Reset Link'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {!authLoading && !canRenderRecoveryForm ? (
          <p className="text-center text-sm text-slate-600">
            New to VIRELEO Assist?{' '}
            <Link
              to="/signup"
              className="font-semibold text-teal-700 hover:text-teal-800 transition-colors"
            >
              Create an account
            </Link>
          </p>
        ) : null}
      </div>
    </AuthLayout>
  );
}
