import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  Menu,
  MessageSquare,
  Plug,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandMark';
import { ButtonLink } from '../components/ui/Button';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { useAuth } from '../context/AuthContext';

interface FeatureOverviewItem {
  index: string;
  title: string;
  description: string;
  icon: typeof Bot;
  featured?: boolean;
}

const LANDING_FEATURES: FeatureOverviewItem[] = [
  {
    index: '01',
    title: 'AI Chatbot',
    description:
      'Configure greetings, response tone, and handoff messages for your website visitors—backed by a live preview before you publish.',
    icon: Bot,
    featured: true,
  },
  {
    index: '02',
    title: 'Conversations',
    description:
      'Review automated customer chats in a calm inbox, filter threads needing follow-up, and send direct team replies when a human touch is needed.',
    icon: MessageSquare,
    featured: true,
  },
  {
    index: '03',
    title: 'Lead Management',
    description:
      'Capture visitor contact details directly from support chats and track leads from initial inquiry to qualified follow-up.',
    icon: Users,
  },
  {
    index: '04',
    title: 'Knowledge Base',
    description:
      'Organize FAQs, company policies, and setup guides so your assistant consistently shares accurate answers.',
    icon: BookOpen,
  },
  {
    index: '05',
    title: 'Analytics',
    description:
      'Monitor conversation volume, automated resolution rates, and common customer inquiry topics without dashboard bloat.',
    icon: BarChart3,
  },
  {
    index: '06',
    title: 'Team Management',
    description:
      'Invite support specialists and managers with clear workspace roles and access statuses.',
    icon: UserCheck,
  },
  {
    index: '07',
    title: 'Integrations',
    description:
      'Install your website chat widget snippet in minutes and connect tools like Slack, HubSpot, Shopify, and Zendesk.',
    icon: Plug,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Create your workspace',
    description:
      'Sign up in seconds and tailor your workspace name, industry focus, and team size during guided onboarding.',
  },
  {
    step: '02',
    title: 'Set up your AI Chatbot',
    description:
      'Choose your assistant name, welcome greeting, and starter FAQs so visitors receive helpful replies right away.',
  },
  {
    step: '03',
    title: 'Manage chats & leads',
    description:
      'Review incoming conversations, track qualified leads, and invite teammates as your support volume grows.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
            <span className="font-display text-base font-semibold tracking-tight">
              VIRELEO Assist
            </span>
          </Link>

          <nav
            aria-label="Public navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#features"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <Link
              to="/dashboard"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Demo Workspace
            </Link>
            <Link
              to="/login"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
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
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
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
              Demo Workspace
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
        {/* Hero Section */}
        <section className="border-b border-slate-200/80 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="text-sm font-medium text-teal-700">
                  AI Customer Support &amp; Lead Management
                </p>

                <h1 className="text-[clamp(2.15rem,4vw,3.25rem)] leading-[1.12] font-semibold tracking-tight text-[#0B162C] text-balance">
                  Support every visitor and capture qualified leads automatically
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  VIRELEO Assist gives your business a calm, reliable AI chatbot,
                  shared conversation inbox, knowledge base, and lead tracker in
                  one straightforward workspace.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <ButtonLink
                    to="/signup"
                    variant="primary"
                    size="lg"
                    trailingIcon={
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    }
                  >
                    Get Started
                  </ButtonLink>

                  <ButtonLink to="/login" variant="secondary" size="lg">
                    Sign In
                  </ButtonLink>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs text-slate-500">
                  <span>Guided 3-step workspace setup</span>
                  <span aria-hidden="true">·</span>
                  <span>No credit card required</span>
                  <span aria-hidden="true">·</span>
                  <Link
                    to="/dashboard"
                    className="font-medium text-teal-700 hover:text-teal-800 underline underline-offset-4"
                  >
                    Preview demo workspace
                  </Link>
                </div>
              </div>

              {/* Architectural Product Preview Card */}
              <div className="lg:col-span-6">
                <div className="bg-[#0B162C] rounded-2xl p-4 sm:p-6 shadow-[0_16px_40px_rgba(11,22,44,0.12)] border border-[#142547]">
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">
                        Workspace Overview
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
                        Hello! I can help with pricing, onboarding, or schedule a
                        product walkthrough for your team.
                      </div>

                      <div className="flex justify-end">
                        <div className="bg-[#0B162C] text-white rounded-xl rounded-tr-sm px-3.5 py-2 text-sm max-w-[82%]">
                          Do you support team roles and annual invoicing?
                        </div>
                      </div>

                      <div className="bg-slate-100 text-slate-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed max-w-[90%]">
                        Yes. Annual invoicing and role-based team access are
                        built in. Leave your work email if you would like a
                        custom quote.
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-3 text-left">
                      <div>
                        <p className="text-[11px] text-slate-500">
                          Resolution rate
                        </p>
                        <p className="text-base font-semibold text-slate-900 tabular-nums font-display">
                          84%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">
                          Captured leads
                        </p>
                        <p className="text-base font-semibold text-slate-900 tabular-nums font-display">
                          18
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">
                          First response
                        </p>
                        <p className="text-base font-semibold text-slate-900 tabular-nums font-display">
                          2 sec
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Overview Section */}
        <section
          id="features"
          className="py-16 sm:py-20 border-b border-slate-200/80"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-teal-700">
                Platform Capabilities
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                Everything needed to run customer support and lead capture
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Designed for business owners and support teams who want clear
                workflows rather than cluttered admin panels.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
              {LANDING_FEATURES.map((feature) => {
                const Icon = feature.icon;
                const spanClass = feature.featured
                  ? 'lg:col-span-3'
                  : 'lg:col-span-2';
                return (
                  <div
                    key={feature.index}
                    className={`bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4 ${spanClass}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-9 h-9 rounded-lg bg-slate-100 text-[#0B162C] inline-flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        {feature.index}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {feature.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How Workspace Onboarding Works */}
        <section id="workflow" className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-teal-700">
                Simple Onboarding
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                From sign-up to a configured workspace in three steps
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="bg-[#F7F8FA] border border-slate-200/80 rounded-xl p-6 space-y-3"
                >
                  <span className="inline-block text-xs font-mono font-medium text-teal-700 tabular-nums">
                    Step {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Quiet conversion band */}
            <div className="mt-12 bg-[#0B162C] text-white rounded-2xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white text-balance">
                  Ready to explore VIRELEO Assist?
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Create a frontend workspace account, complete guided
                  onboarding, or sign in with the demo credentials.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-teal-300"
                      aria-hidden="true"
                    />
                    Instant workspace preview
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>8 integrated SaaS modules</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium bg-teal-600 text-white hover:bg-teal-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium bg-white/10 text-white hover:bg-white/15 border border-white/15 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In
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
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <Link to="/signup" className="hover:text-slate-900 transition-colors">
              Create Account
            </Link>
            <Link to="/login" className="hover:text-slate-900 transition-colors">
              Sign In
            </Link>
            <Link
              to="/onboarding"
              className="hover:text-slate-900 transition-colors"
            >
              Onboarding
            </Link>
            <Link
              to="/dashboard"
              className="hover:text-slate-900 transition-colors"
            >
              Demo Workspace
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
