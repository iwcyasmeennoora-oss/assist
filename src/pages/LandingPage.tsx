import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Menu,
  MessageSquare,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandMark';
import { ButtonLink } from '../components/ui/Button';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { useAuth } from '../context/AuthContext';

type FeatureKey = 'assistant' | 'inbox' | 'leads' | 'workspace';

interface FeaturePillar {
  key: FeatureKey;
  index: string;
  label: string;
  title: string;
  summary: string;
  highlights: string[];
  icon: typeof Bot;
}

const FEATURE_PILLARS: FeaturePillar[] = [
  {
    key: 'assistant',
    index: '01',
    label: 'AI Chatbot',
    title: 'Knowledge-grounded answers with instant human handoff',
    summary:
      'Configure your assistant name, welcome greeting, and tone once. Replies draw directly from your published Knowledge Base and fall back honestly when a team member is needed.',
    highlights: [
      'Grounded strictly in your published FAQs, policies, and guides',
      'Customizable response tone and offline handoff message',
      'Live preview panel to test visitor questions before publishing',
    ],
    icon: Bot,
  },
  {
    key: 'inbox',
    index: '02',
    label: 'Shared Inbox',
    title: 'Every customer thread organized in one calm queue',
    summary:
      'Monitor automated conversations in real time, filter open inquiries that need attention, and step in with direct replies whenever a specialist touch matters.',
    highlights: [
      'Real-time message synchronization across your support team',
      'One-click filtering between Needs Reply and Resolved threads',
      'Full chat history preserved alongside visitor contact details',
    ],
    icon: MessageSquare,
  },
  {
    key: 'leads',
    index: '03',
    label: 'Lead Pipeline',
    title: 'Capture qualified inquiries straight from support chats',
    summary:
      'Turn high-intent visitor conversations into structured leads without spreadsheets. Track every prospect from initial contact through qualification.',
    highlights: [
      'Captures visitor name, work email, company, and traffic source',
      'Clear pipeline stages: New, Qualified, and Contacted',
      'Inline editing and stage updates scoped to your workspace',
    ],
    icon: Users,
  },
  {
    key: 'workspace',
    index: '04',
    label: 'Docs, Team & Insights',
    title: 'Manage articles, team roles, channels, and metrics together',
    summary:
      'Publish or draft Knowledge Base articles, invite support agents with role-based permissions, connect integrations, and review resolution performance.',
    highlights: [
      'Role-based access control for Admins, Support Agents, and Viewers',
      'Draft and publish workflow for FAQs, Policies, and Guides',
      'Clear analytics on resolution rate, lead capture, and chat topics',
    ],
    icon: BookOpen,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create your workspace',
    description:
      'Sign up and set your company name, industry, and support email in a guided three-step onboarding flow.',
    outcome: 'Ready in under 2 minutes',
  },
  {
    step: '02',
    title: 'Publish your Knowledge Base',
    description:
      'Add your FAQs, refund policies, and setup guides, then tailor your assistant’s greeting and response tone.',
    outcome: 'Answers grounded in your docs',
  },
  {
    step: '03',
    title: 'Reply to chats & track leads',
    description:
      'Let the assistant answer common questions automatically while your team resolves escalations and follows up on leads.',
    outcome: 'One workspace for your team',
  },
];

function FeaturePreviewPanel({ activeKey }: { activeKey: FeatureKey }) {
  if (activeKey === 'assistant') {
    return (
      <div className="bg-[#F7F8FA] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-slate-200/80">
          <div>
            <p className="text-xs text-slate-500">Visitor Preview</p>
            <p className="text-sm font-semibold text-slate-900">
              VIRELEO Support Assistant
            </p>
          </div>
          <StatusIndicator variant="active" label="Grounded in KB" />
        </div>

        <div className="space-y-3">
          <div className="flex justify-end">
            <div className="bg-[#0B162C] text-white rounded-xl rounded-tr-sm px-3.5 py-2 text-sm max-w-[82%]">
              What is included in your 14-day review policy?
            </div>
          </div>

          <div className="space-y-1.5 max-w-[92%]">
            <div className="bg-white text-slate-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              Both monthly and annual subscriptions include a 14-day review
              window for refunds. Would you like me to connect you with billing
              support?
            </div>
            <p className="text-xs text-slate-500 px-1">
              Source: Subscription Billing &amp; Refund Policy
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (activeKey === 'inbox') {
    return (
      <div className="bg-[#F7F8FA] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-slate-200/80">
          <p className="text-sm font-semibold text-slate-900">
            Active Inbox Queue
          </p>
          <span className="text-xs text-slate-500 tabular-nums">
            Live sync · 2 open
          </span>
        </div>

        <div className="divide-y divide-slate-200/70">
          <div className="py-3 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">
                Marcus Chen · Northwind Labs
              </p>
              <p className="text-xs text-slate-600 mt-0.5 truncate">
                Do you support annual invoicing for 15+ team seats?
              </p>
            </div>
            <StatusIndicator variant="pending" label="Needs Reply" />
          </div>

          <div className="py-3 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">
                Elena Rostova · Meridian Studio
              </p>
              <p className="text-xs text-slate-600 mt-0.5 truncate">
                Widget snippet verified on our pricing page.
              </p>
            </div>
            <StatusIndicator variant="active" label="Resolved" />
          </div>
        </div>
      </div>
    );
  }

  if (activeKey === 'leads') {
    return (
      <div className="bg-[#F7F8FA] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-slate-200/80">
          <p className="text-sm font-semibold text-slate-900">
            Captured Leads
          </p>
          <span className="text-xs text-slate-500 tabular-nums">
            Updated from chat
          </span>
        </div>

        <div className="divide-y divide-slate-200/70 text-sm">
          <div className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-slate-900 truncate">
                Priya Nair
              </p>
              <p className="text-xs text-slate-500 truncate">
                Lattice Cloud · Pricing Chat
              </p>
            </div>
            <span className="text-xs font-medium text-teal-700 whitespace-nowrap shrink-0">
              Qualified
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-slate-900 truncate">
                Daniel Brooks
              </p>
              <p className="text-xs text-slate-500 truncate">
                Harbor Health · Demo Request
              </p>
            </div>
            <span className="text-xs font-medium text-sky-700 whitespace-nowrap shrink-0">
              New Inquiry
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-slate-900 truncate">
                Sofia Alvarez
              </p>
              <p className="text-xs text-slate-500 truncate">
                Kestrel Ops · Website Widget
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
              Contacted
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F8FA] rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-slate-200/80">
        <p className="text-sm font-semibold text-slate-900">
          Workspace Governance &amp; Docs
        </p>
        <span className="text-xs text-slate-500">Role-based access</span>
      </div>

      <div className="divide-y divide-slate-200/70 text-sm">
        <div className="py-3 flex items-center justify-between gap-4">
          <div>
            <p className="font-medium text-slate-900">
              Getting Started &amp; Widget Installation
            </p>
            <p className="text-xs text-slate-500">Guides · Published for AI</p>
          </div>
          <StatusIndicator variant="active" label="Live" />
        </div>

        <div className="py-3 flex items-center justify-between gap-4">
          <div>
            <p className="font-medium text-slate-900">
              Subscription Billing &amp; Refund Policy
            </p>
            <p className="text-xs text-slate-500">Policies · Published for AI</p>
          </div>
          <StatusIndicator variant="active" label="Live" />
        </div>

        <div className="pt-3 flex items-center justify-between gap-4 text-xs text-slate-600">
          <span>Workspace Roles: Admin / Support Agent / Viewer</span>
          <span className="font-medium text-teal-700 whitespace-nowrap">
            RLS Protected
          </span>
        </div>
      </div>
    </div>
  );
}

export function LandingPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState<FeatureKey>('assistant');

  const currentPillar =
    FEATURE_PILLARS.find((item) => item.key === activeFeature) ??
    FEATURE_PILLARS[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900">
      {/* Public Top Navigation Bar (3-zone contract) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0"
          >
            <BrandMark tone="light" />
            <span className="font-display text-base font-semibold tracking-tight whitespace-nowrap shrink-0">
              VIRELEO Assist
            </span>
          </Link>

          <nav
            aria-label="Public navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#home"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#features"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <Link
              to="/dashboard"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Workspace
            </Link>
            <Link
              to="/login"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <ButtonLink
              to={user ? '/dashboard' : '/signup'}
              variant="primary"
              size="md"
              className="hidden sm:inline-flex"
            >
              {user ? 'Open Workspace' : 'Get Started'}
            </ButtonLink>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile dropdown nav */}
        {mobileMenuOpen ? (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1.5">
            <a
              href="#home"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Features
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              How It Works
            </a>
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Workspace
            </Link>
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Sign In
            </Link>
            <div className="pt-2">
              <ButtonLink
                to={user ? '/dashboard' : '/signup'}
                variant="primary"
                size="md"
                className="w-full"
              >
                {user ? 'Open Workspace' : 'Get Started'}
              </ButtonLink>
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">
        {/* Home / Hero Section */}
        <section id="home" className="border-b border-slate-200/80 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="text-sm font-medium text-teal-700">
                  AI Customer Support &amp; Lead Capture
                </p>

                <h1 className="text-[clamp(2.25rem,4vw,3.35rem)] leading-[1.1] font-semibold tracking-tight text-[#0B162C] text-balance">
                  Instant answers for visitors. Qualified leads for your team.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Turn your help docs into an accurate AI assistant, manage
                  conversations in one shared inbox, and track every inbound
                  inquiry from first question to follow-up.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <ButtonLink
                    to={user ? '/dashboard' : '/signup'}
                    variant="primary"
                    size="lg"
                    trailingIcon={
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    }
                  >
                    {user ? 'Open Workspace' : 'Get Started Free'}
                  </ButtonLink>

                  <ButtonLink to="/login" variant="secondary" size="lg">
                    Sign In
                  </ButtonLink>
                </div>

                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 pt-2 text-xs text-slate-500">
                  <span>3-minute guided setup</span>
                  <span aria-hidden="true">·</span>
                  <span>Grounded in your Knowledge Base</span>
                  <span aria-hidden="true">·</span>
                  <Link
                    to={user ? '/dashboard' : '/signup'}
                    className="font-medium text-teal-700 hover:text-teal-800 underline underline-offset-4"
                  >
                    {user ? 'Open Workspace' : 'Create Free Workspace'}
                  </Link>
                </div>
              </div>

              {/* Architectural Product Preview Card */}
              <div className="lg:col-span-6">
                <div className="bg-[#0B162C] rounded-2xl p-4 sm:p-6 shadow-[0_16px_40px_rgba(11,22,44,0.12)] border border-[#142547]">
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">
                        Live Assistant Preview
                      </p>
                      <p className="text-sm font-semibold text-white truncate">
                        VIRELEO Support Assistant
                      </p>
                    </div>
                    <StatusIndicator
                      variant="active"
                      label="Active"
                      className="!text-teal-300 text-xs"
                    />
                  </div>

                  <div className="mt-4 bg-white rounded-xl p-4 sm:p-5 space-y-4">
                    <div className="space-y-2.5">
                      <div className="bg-slate-100 text-slate-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed max-w-[88%]">
                        Hello! Ask anything about our plans, setup, or policies.
                      </div>

                      <div className="flex justify-end">
                        <div className="bg-[#0B162C] text-white rounded-xl rounded-tr-sm px-3.5 py-2 text-sm max-w-[82%]">
                          Do you support team roles and annual invoicing?
                        </div>
                      </div>

                      <div className="bg-slate-100 text-slate-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed max-w-[90%]">
                        Yes. Annual invoicing and role-based access for Admins
                        and Support Agents are built in. Share your work email if
                        you would like a tailored walkthrough.
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-slate-100 grid grid-cols-3 gap-4 text-left">
                      <div>
                        <p className="text-xs text-slate-500">
                          Resolution rate
                        </p>
                        <p className="text-lg font-semibold text-slate-900 tabular-nums font-display mt-0.5">
                          84%
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">
                          Captured leads
                        </p>
                        <p className="text-lg font-semibold text-slate-900 tabular-nums font-display mt-0.5">
                          18
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">
                          Median reply
                        </p>
                        <p className="text-lg font-semibold text-slate-900 tabular-nums font-display mt-0.5">
                          1.2 sec
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section — Interactive 4-Pillar Showcase */}
        <section
          id="features"
          className="py-16 sm:py-24 border-b border-slate-200/80"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-teal-700">Features</p>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B162C] text-balance">
                  Four focused tools built to work together
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                  Select a capability below to inspect how your team answers
                  questions, manages conversations, and qualifies leads in one
                  place.
                </p>
              </div>

              {/* Clean segmented feature selector */}
              <div
                role="tablist"
                aria-label="Platform capabilities"
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start lg:self-auto"
              >
                {FEATURE_PILLARS.map((pillar) => {
                  const selected = pillar.key === activeFeature;
                  return (
                    <button
                      key={pillar.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveFeature(pillar.key)}
                      className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-white text-[#0B162C] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {pillar.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Focused Feature Spotlight */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-5">
                  <div className="flex items-center gap-2.5 text-xs font-medium text-teal-700">
                    <span className="font-mono tabular-nums">
                      {currentPillar.index}.
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentPillar.label}</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0B162C] text-balance">
                    {currentPillar.title}
                  </h3>

                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {currentPillar.summary}
                  </p>

                  <ul className="space-y-2.5 pt-1">
                    {currentPillar.highlights.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm text-slate-700"
                      >
                        <Check
                          className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-6">
                  <FeaturePreviewPanel activeKey={activeFeature} />
                </div>
              </div>
            </div>

            {/* Clean 2x2 / 4-column summary index (balanced, zero orphan cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {FEATURE_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                const isSelected = pillar.key === activeFeature;
                return (
                  <button
                    key={pillar.key}
                    type="button"
                    onClick={() => setActiveFeature(pillar.key)}
                    className={`text-left rounded-xl p-5 border transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                      isSelected
                        ? 'bg-white border-teal-700/50 shadow-[0_2px_10px_rgba(15,118,110,0.08)]'
                        : 'bg-white/70 border-slate-200/80 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-teal-700 text-white'
                            : 'bg-slate-100 text-[#0B162C]'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        {pillar.index}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {pillar.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {pillar.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="workflow"
          className="py-16 sm:py-24 bg-white border-b border-slate-200/80"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-medium text-teal-700">How It Works</p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B162C] text-balance">
                Launch a reliable support desk in three clear steps
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Go from a blank account to an active, Knowledge Base-backed
                assistant without engineering setup.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="bg-[#F7F8FA] border border-slate-200/90 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-3">
                    <p className="text-xs font-mono font-semibold text-teal-700 tabular-nums">
                      Step {item.step}
                    </p>
                    <h3 className="text-lg font-semibold text-[#0B162C]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200/80 flex items-center gap-2 text-xs font-medium text-slate-700">
                    <CheckCircle2
                      className="w-4 h-4 text-teal-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item.outcome}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Quiet conversion band */}
            <div className="mt-12 bg-[#0B162C] text-white rounded-2xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2.5 max-w-xl">
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white text-balance">
                  Ready to set up your support workspace?
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Create your workspace in minutes, connect your Knowledge Base,
                  and manage every support chat and lead in one place.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-300">
                  <span>Guided onboarding</span>
                  <span aria-hidden="true">·</span>
                  <span>Role-based team access</span>
                  <span aria-hidden="true">·</span>
                  <span>No credit card required</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to={user ? '/dashboard' : '/signup'}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium bg-teal-600 text-white hover:bg-teal-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{user ? 'Open Workspace' : 'Get Started'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium bg-white/10 text-white hover:bg-white/15 border border-white/15 transition-colors whitespace-nowrap shrink-0"
                >
                  {user ? 'Go to Dashboard' : 'Sign In'}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1.5">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-slate-900"
            >
              <BrandMark tone="light" />
              <span className="font-display text-sm font-semibold tracking-tight">
                VIRELEO Assist
              </span>
            </Link>
            <p className="text-xs text-slate-500">
              AI customer support and lead management platform.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600"
          >
            <a href="#home" className="hover:text-slate-900 transition-colors">
              Home
            </a>
            <a
              href="#features"
              className="hover:text-slate-900 transition-colors"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 transition-colors"
            >
              How It Works
            </a>
            <Link to="/signup" className="hover:text-slate-900 transition-colors">
              Create Account
            </Link>
            <Link to="/login" className="hover:text-slate-900 transition-colors">
              Sign In
            </Link>
            <Link
              to="/dashboard"
              className="hover:text-slate-900 transition-colors"
            >
              Workspace
            </Link>
          </nav>

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} VIRELEO Assist
          </p>
        </div>
      </footer>
    </div>
  );
}
