import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertBanner } from '../components/ui/AlertBanner';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import {
  FormField,
  SelectInput,
  TextInput,
  Textarea,
} from '../components/ui/FormField';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import {
  type WorkspaceOnboardingData,
  useAuth,
} from '../context/AuthContext';

const STEP_LABELS = [
  { step: 1, title: 'Workspace' },
  { step: 2, title: 'AI Chatbot' },
  { step: 3, title: 'Confirm & Launch' },
] as const;

export function OnboardingPage() {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-[#F7F8FA] text-slate-900 px-4"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <span
            className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-teal-700 animate-spin"
            aria-hidden="true"
          />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <OnboardingWizard />;
}

function OnboardingWizard() {
  const navigate = useNavigate();
  const { user, onboarding, completeOnboarding } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [formData, setFormData] = useState<WorkspaceOnboardingData>({
    ...onboarding,
    workspaceName:
      user?.companyName || onboarding.workspaceName || 'VIRELEO Assist',
  });
  const [error, setError] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);

  const handleNextStep = () => {
    if (step === 1) {
      if (!formData.workspaceName.trim()) {
        setError('Please enter your workspace or company name to continue.');
        return;
      }
      setError(null);
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!formData.assistantName.trim() || !formData.welcomeGreeting.trim()) {
        setError('Assistant name and welcome greeting are required.');
        return;
      }
      setError(null);
      setStep(3);
    }
  };

  const handleLaunch = async () => {
    setIsLaunching(true);
    setError(null);
    try {
      const result = await completeOnboarding({
        ...formData,
        workspaceName: formData.workspaceName.trim(),
        assistantName: formData.assistantName.trim(),
        welcomeGreeting: formData.welcomeGreeting.trim(),
      });
      if (!result.ok) {
        setError(
          result.error ?? 'Unable to save workspace onboarding right now.'
        );
        return;
      }
      navigate('/dashboard');
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900">
      {/* Onboarding Top Bar */}
      <header className="h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-slate-900 whitespace-nowrap"
        >
          <BrandMark tone="light" />
          <span className="font-display text-base font-semibold tracking-tight">
            VIRELEO Assist
          </span>
        </Link>

        <Link
          to="/dashboard"
          className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          Skip to Dashboard
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
        <div className="w-full max-w-2xl space-y-6">
          {/* Header & Step Progress */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-teal-700 tabular-nums">
                Step {step} of 3
              </p>
              {user ? (
                <p className="text-xs text-slate-500">
                  Signed in as {user.fullName}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
                {step === 1
                  ? 'Set up your workspace'
                  : step === 2
                    ? 'Personalize your AI Chatbot'
                    : 'Review and launch your workspace'}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {step === 1
                  ? 'Confirm your organization details so VIRELEO Assist tailors your workspace.'
                  : step === 2
                    ? 'Choose how your customer-facing assistant introduces itself to visitors.'
                    : 'Verify your initial setup before entering the VIRELEO Assist dashboard.'}
              </p>
            </div>

            {/* Clean Step Bar */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {STEP_LABELS.map((item) => {
                const isDone = item.step < step;
                const isCurrent = item.step === step;
                return (
                  <div key={item.step} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        isCurrent
                          ? 'bg-[#0B162C]'
                          : isDone
                            ? 'bg-teal-600'
                            : 'bg-slate-200'
                      }`}
                    />
                    <p
                      className={`text-xs font-medium ${
                        isCurrent || isDone ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      0{item.step}. {item.title}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {error ? (
            <AlertBanner
              variant="error"
              message={error}
              onDismiss={() => setError(null)}
            />
          ) : null}

          <Card padding="lg">
            {step === 1 ? (
              <div className="space-y-5">
                <FormField
                  id="onboarding-workspace-name"
                  label="Workspace or company name"
                  required
                >
                  <TextInput
                    id="onboarding-workspace-name"
                    value={formData.workspaceName}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        workspaceName: e.target.value,
                      }))
                    }
                    placeholder="Northwind Labs"
                  />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField id="onboarding-industry" label="Industry">
                    <SelectInput
                      id="onboarding-industry"
                      value={formData.industry}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          industry: e.target.value,
                        }))
                      }
                    >
                      <option value="SaaS & Software">SaaS &amp; Software</option>
                      <option value="E-Commerce & Retail">
                        E-Commerce &amp; Retail
                      </option>
                      <option value="Professional Services">
                        Professional Services
                      </option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Education">Education</option>
                    </SelectInput>
                  </FormField>

                  <FormField id="onboarding-team-size" label="Team size">
                    <SelectInput
                      id="onboarding-team-size"
                      value={formData.teamSize}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          teamSize: e.target.value,
                        }))
                      }
                    >
                      <option value="1-5">1–5 team members</option>
                      <option value="6-20">6–20 team members</option>
                      <option value="21-50">21–50 team members</option>
                      <option value="50+">50+ team members</option>
                    </SelectInput>
                  </FormField>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    id="onboarding-assistant-name"
                    label="AI Chatbot name"
                    required
                  >
                    <TextInput
                      id="onboarding-assistant-name"
                      value={formData.assistantName}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          assistantName: e.target.value,
                        }))
                      }
                    />
                  </FormField>

                  <FormField
                    id="onboarding-goal"
                    label="Primary assistant focus"
                  >
                    <SelectInput
                      id="onboarding-goal"
                      value={formData.primaryGoal}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          primaryGoal: e.target.value as
                            | 'support'
                            | 'leads'
                            | 'both',
                        }))
                      }
                    >
                      <option value="both">Support &amp; Lead Capture</option>
                      <option value="support">Customer Support Only</option>
                      <option value="leads">Lead Capture Only</option>
                    </SelectInput>
                  </FormField>
                </div>

                <FormField
                  id="onboarding-greeting"
                  label="Visitor welcome greeting"
                  required
                  hint="You can refine this anytime inside the AI Chatbot section."
                >
                  <Textarea
                    id="onboarding-greeting"
                    rows={3}
                    value={formData.welcomeGreeting}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        welcomeGreeting: e.target.value,
                      }))
                    }
                  />
                </FormField>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 divide-y divide-slate-200/80 text-sm">
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="text-slate-600">Workspace</span>
                    <span className="font-semibold text-slate-900">
                      {formData.workspaceName}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="text-slate-600">Industry &amp; team</span>
                    <span className="text-slate-900">
                      {formData.industry} · {formData.teamSize}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="text-slate-600">Chatbot name</span>
                    <span className="font-medium text-slate-900">
                      {formData.assistantName}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="text-slate-600">Initial status</span>
                    <StatusIndicator variant="active" label="Ready to launch" />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.preloadFaqs}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        preloadFaqs: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 cursor-pointer"
                  />
                  <span>
                    Include illustrative starter FAQs and demo workspace metrics
                    so I can explore right away.
                  </span>
                </label>
              </div>
            ) : null}

            {/* Step Footer Controls */}
            <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  leadingIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
                  onClick={() => {
                    setError(null);
                    setStep((prev) => (prev === 3 ? 2 : 1));
                  }}
                >
                  Back
                </Button>
              ) : (
                <span className="text-xs text-slate-500">
                  Frontend setup preview
                </span>
              )}

              {step < 3 ? (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  trailingIcon={
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  }
                  onClick={handleNextStep}
                >
                  Continue
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={isLaunching}
                  leadingIcon={
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  }
                  onClick={handleLaunch}
                >
                  {isLaunching ? 'Launching...' : 'Launch Workspace'}
                </Button>
              )}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
