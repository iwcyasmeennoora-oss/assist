import React from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../ui/BrandMark';

export interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  'Configure your AI Chatbot with a live visitor preview',
  'Manage customer conversations and captured leads in one place',
  'Organize FAQs, policies, team roles, and website integrations',
];

export function AuthLayout({ title, description, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F8FA] text-slate-900">
      {/* Desktop Deep Navy Brand Panel */}
      <aside className="hidden lg:flex lg:w-[420px] xl:w-[460px] shrink-0 bg-[#0B162C] text-white p-10 flex-col justify-between border-r border-[#142547]">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-white whitespace-nowrap"
          >
            <BrandMark tone="dark" />
            <span className="font-display text-base font-semibold tracking-tight">
              VIRELEO Assist
            </span>
          </Link>

          <div className="mt-14 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-white text-balance">
              Calm, structured AI support for modern businesses
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Set up your customer support assistant, organize help articles,
              and track incoming leads without clutter.
            </p>
          </div>

          <ul className="mt-8 space-y-3.5">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-slate-200 leading-relaxed"
              >
                <CheckCircle2
                  className="w-4 h-4 text-teal-300 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-8 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span>Frontend workspace preview</span>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to site</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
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
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to site</span>
        </Link>
      </header>

      {/* Auth Form Area */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-10 py-10 sm:py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
              {title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {description}
            </p>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}
