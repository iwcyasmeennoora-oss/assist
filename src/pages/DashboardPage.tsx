import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '../components/layout/PageContainer';
import { ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { WorkspaceStatusBanner } from '../components/ui/WorkspaceStatusBanner';
import { EIGHT_FEATURE_ITEMS } from '../config/navigation';
import { useAuth } from '../context/AuthContext';
import {
  DASHBOARD_CHATBOT_STATUS,
  DASHBOARD_RECENT_ACTIVITY,
  DASHBOARD_SUMMARY_METRICS,
} from '../data/demoDashboard';
import {
  type DashboardSnapshot,
  getDashboardSnapshot,
} from '../services/workspaceService';

const DEMO_SNAPSHOT: DashboardSnapshot = {
  chatbotStatus: DASHBOARD_CHATBOT_STATUS,
  metrics: DASHBOARD_SUMMARY_METRICS,
  recentActivity: DASHBOARD_RECENT_ACTIVITY,
};

export function DashboardPage() {
  const { workspace, workspaceRole, isLiveWorkspace } = useAuth();
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(DEMO_SNAPSHOT);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isLiveWorkspace || !workspace?.id) {
      setSnapshot(DEMO_SNAPSHOT);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    getDashboardSnapshot(workspace.id, {
      publishedArticlesOnly: workspaceRole !== 'Admin',
    })
      .then((res) => {
        if (cancelled) return;
        if (res.snapshot) {
          setSnapshot(res.snapshot);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isLiveWorkspace, workspace?.id, workspaceRole]);

  return (
    <PageContainer
      title={
        workspace?.name
          ? `Welcome to ${workspace.name}`
          : 'Welcome to VIRELEO Assist'
      }
      description="Monitor your AI support assistant, customer conversations, lead capture, and workspace tools from one place."
      action={
        <ButtonLink
          to="/chatbot"
          variant="primary"
          size="md"
          trailingIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
        >
          Configure AI Chatbot
        </ButtonLink>
      }
    >
      <div className="space-y-6">
        <WorkspaceStatusBanner />

        {/* Prominent chatbot status section */}
        <section aria-labelledby="chatbot-status-heading">
          <div className="bg-[#0B162C] text-white rounded-xl border border-[#142547] shadow-[0_2px_8px_rgba(11,22,44,0.08)] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <h2
                  id="chatbot-status-heading"
                  className="text-base font-semibold tracking-tight text-white"
                >
                  AI Chatbot Status
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-white/10">
                  <StatusIndicator
                    variant={snapshot.chatbotStatus.variant}
                    label={snapshot.chatbotStatus.statusLabel}
                    className="!text-teal-300 text-xs"
                  />
                </span>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                {snapshot.chatbotStatus.summary}
              </p>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>{snapshot.chatbotStatus.channelLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{snapshot.chatbotStatus.coverageLabel}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isLiveWorkspace
                    ? isLoading
                      ? 'Syncing workspace...'
                      : 'Live workspace'
                    : 'Illustrative preview'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/chatbot"
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium bg-teal-600 text-white hover:bg-teal-500 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Preview &amp; Configure</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/conversations"
                className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium bg-white/10 text-white hover:bg-white/15 border border-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                Open Conversations
              </Link>
            </div>
          </div>
        </section>

        {/* Four compact summary metrics */}
        <section aria-labelledby="summary-metrics-heading">
          <div className="flex items-baseline justify-between gap-4 mb-3">
            <h2
              id="summary-metrics-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Performance snapshot
            </h2>
            <span className="text-xs text-slate-500">
              {isLiveWorkspace ? 'Connected workspace metrics' : 'Illustrative demo metrics'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {snapshot.metrics.map((metric) => (
              <Card key={metric.id} padding="md">
                <p className="text-xs font-medium text-slate-500">
                  {metric.label}
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums font-display">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs text-slate-600">{metric.context}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Eight feature shortcuts arranged neatly */}
        <section aria-labelledby="feature-shortcuts-heading">
          <div className="flex items-baseline justify-between gap-4 mb-3">
            <h2
              id="feature-shortcuts-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Platform features
            </h2>
            <span className="text-xs text-slate-500">
              Jump directly to any workspace area
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {EIGHT_FEATURE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className="group bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-teal-700/40 hover:shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition-all duration-150 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="w-9 h-9 rounded-lg bg-slate-100 text-[#0B162C] inline-flex items-center justify-center shrink-0 group-hover:bg-teal-50 group-hover:text-teal-700 transition-colors">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-slate-300 group-hover:text-teal-700 transition-colors shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#0B162C]">
                      {item.label}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Compact recent activity section */}
        <section aria-labelledby="recent-activity-heading">
          <div className="flex items-baseline justify-between gap-4 mb-3">
            <h2
              id="recent-activity-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Recent activity
            </h2>
            <Link
              to="/analytics"
              className="text-xs font-medium text-teal-700 hover:text-teal-800 transition-colors whitespace-nowrap"
            >
              View analytics
            </Link>
          </div>

          <Card padding="none">
            {snapshot.recentActivity.length === 0 ? (
              <div className="px-5 py-6 text-sm text-slate-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span>
                  No workspace activity recorded yet. Start by adding a Knowledge Base article or reviewing your AI Chatbot greeting.
                </span>
                <Link
                  to="/knowledge-base"
                  className="text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap"
                >
                  Open Knowledge Base
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {snapshot.recentActivity.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.path}
                      className="group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4 px-5 py-3.5 hover:bg-slate-50/80 transition-colors duration-150"
                    >
                      <span className="text-sm font-medium text-slate-900 group-hover:text-[#0B162C]">
                        {item.title}
                      </span>
                      <span className="flex items-center gap-2 text-xs text-slate-500 shrink-0">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.timestamp}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </PageContainer>
  );
}
