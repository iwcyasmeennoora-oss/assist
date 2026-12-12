import { useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormField, TextInput } from '../components/ui/FormField';
import { useAuth } from '../context/AuthContext';

interface SignupErrors {
  fullName?: string;
  email?: string;
  companyName?: string;
  password?: string;
  confirmPassword?: string;
  acceptedTerms?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignupPage() {
  const navigate = useNavigate();
  const { registerAccount } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showTermsSummary, setShowTermsSummary] = useState(false);

  const [errors, setErrors] = useState<SignupErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): SignupErrors => {
    const next: SignupErrors = {};

    if (!fullName.trim()) {
      next.fullName = 'Full name is required.';
    }
    if (!email.trim()) {
      next.email = 'Work email is required.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = 'Enter a valid work email address.';
    }
    if (!companyName.trim()) {
      next.companyName = 'Company name is required.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (!confirmPassword) {
      next.confirmPassword = 'Confirm your password.';
    } else if (password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptedTerms) {
      next.acceptedTerms =
        'You must accept the terms and conditions to continue.';
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setFormError('Please review the highlighted fields before creating your account.');
      setConfirmationNotice(null);
      return;
    }

    setFormError(null);
    setConfirmationNotice(null);
    setIsSubmitting(true);

    try {
      const result = await registerAccount({
        fullName,
        email,
        companyName,
        password,
      });

      if (!result.ok) {
        setFormError(result.error ?? 'Unable to create your account right now.');
        return;
      }

      if (result.needsEmailConfirmation) {
        setConfirmationNotice(
          `Account created for ${email.trim().toLowerCase()}. Check your inbox to confirm your email address, then sign in to complete workspace onboarding.`
        );
        return;
      }

      navigate('/onboarding');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your VIRELEO Assist account"
      description="Start your guided workspace setup to configure your AI Chatbot and lead capture tools."
    >
      <div className="space-y-5">
        {formError ? (
          <AlertBanner
            variant="error"
            message={formError}
            onDismiss={() => setFormError(null)}
          />
        ) : null}

        {confirmationNotice ? (
          <AlertBanner
            variant="success"
            title="Confirm your email address"
            message={confirmationNotice}
          />
        ) : null}

        <Card>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField
              id="signup-full-name"
              label="Full name"
              required
              error={errors.fullName}
            >
              <TextInput
                id="signup-full-name"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) {
                    setErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                placeholder="Jordan Taylor"
              />
            </FormField>

            <FormField
              id="signup-email"
              label="Work email"
              required
              error={errors.email}
            >
              <TextInput
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="jordan@company.com"
              />
            </FormField>

            <FormField
              id="signup-company"
              label="Company name"
              required
              error={errors.companyName}
            >
              <TextInput
                id="signup-company"
                autoComplete="organization"
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  if (errors.companyName) {
                    setErrors((prev) => ({ ...prev, companyName: undefined }));
                  }
                }}
                placeholder="Northwind Labs"
              />
            </FormField>

            <FormField
              id="signup-password"
              label="Password"
              required
              hint="Minimum 8 characters."
              error={errors.password}
            >
              <div className="relative">
                <TextInput
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder="Create a password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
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

            <FormField
              id="signup-confirm-password"
              label="Confirm password"
              required
              error={errors.confirmPassword}
            >
              <div className="relative">
                <TextInput
                  id="signup-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: undefined,
                      }));
                    }
                  }}
                  placeholder="Re-enter your password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </FormField>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-start gap-2.5">
                <input
                  id="signup-terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    if (errors.acceptedTerms) {
                      setErrors((prev) => ({
                        ...prev,
                        acceptedTerms: undefined,
                      }));
                    }
                  }}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 cursor-pointer"
                />
                <label
                  htmlFor="signup-terms"
                  className="text-xs text-slate-600 leading-relaxed"
                >
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setShowTermsSummary((prev) => !prev)}
                    className="font-medium text-teal-700 hover:text-teal-800 underline underline-offset-2 cursor-pointer"
                  >
                    Terms and Conditions
                  </button>{' '}
                  for using the VIRELEO Assist frontend preview.
                </label>
              </div>

              {errors.acceptedTerms ? (
                <p className="text-xs text-red-600" role="alert">
                  {errors.acceptedTerms}
                </p>
              ) : null}

              {showTermsSummary ? (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 leading-relaxed">
                  VIRELEO Assist is currently running as a frontend-only demo.
                  Information entered here stays in your local browser session
                  and is not transmitted to any external server.
                </div>
              ) : null}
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
                {isSubmitting ? 'Creating Account...' : 'Create Account'}
              </Button>
            </div>
          </form>
        </Card>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-teal-700 hover:text-teal-800 transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
