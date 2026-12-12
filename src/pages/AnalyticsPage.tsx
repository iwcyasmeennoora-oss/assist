import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { TextInput } from '../components/ui/FormField';
import { WorkspaceStatusBanner } from '../components/ui/WorkspaceStatusBanner';
import { useAuth } from '../context/AuthContext';
import {
  type AnalyticsSnapshot,
  getAnalyticsSnapshot,
} from '../services/workspaceService';

type Timeframe = '7d' | '30d' | 'custom';

function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function escapeCsvCell(raw: string): string {
  const value = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

const DEMO_ANALYTICS_DATA: Record<'7d' | '30d', AnalyticsSnapshot> = {
  '7d': {
    dateRangeLabel: 'Last 7 days',
    metrics: [
      { label: 'Total conversations', value: '142', note: '+14% vs prior 7 days' },
      { label: 'Automated resolution', value: '84%', note: '119 resolved by AI' },
      { label: 'Qualified leads', value: '18', note: '12.6% chat-to-lead rate' },
      { label: 'Median first reply', value: '2s', note: 'Instant widget greeting' },
    ],
    topics: [
      { topic: 'Pricing & Billing Questions', share: 42, count: '60 chats' },
      { topic: 'Product Setup & Onboarding', share: 28, count: '40 chats' },
      { topic: 'Demo & Sales Requests', share: 19, count: '27 chats' },
      { topic: 'Account & Policy Inquiries', share: 11, count: '15 chats' },
    ],
  },
  '30d': {
    dateRangeLabel: 'Last 30 days',
    metrics: [
      { label: 'Total conversations', value: '586', note: '+22% vs prior 30 days' },
      { label: 'Automated resolution', value: '81%', note: '475 resolved by AI' },
      { label: 'Qualified leads', value: '74', note: '12.6% chat-to-lead rate' },
      { label: 'Median first reply', value: '2s', note: 'Instant widget greeting' },
    ],
    topics: [
      { topic: 'Pricing & Billing Questions', share: 39, count: '229 chats' },
      { topic: 'Product Setup & Onboarding', share: 31, count: '182 chats' },
      { topic: 'Demo & Sales Requests', share: 18, count: '105 chats' },
      { topic: 'Account & Policy Inquiries', share: 12, count: '70 chats' },
    ],
  },
};

function buildDemoCustomSnapshot(
  startDate: string,
  endDate: string
): AnalyticsSnapshot | null {
  if (!startDate || !endDate || startDate > endDate) return null;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const days = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / 86400000) + 1
  );
  const totalChats = days * 19;
  const resolvedChats = Math.round(totalChats * 0.82);
  const leadsCount = Math.max(1, Math.round(totalChats * 0.126));

  return {
    dateRangeLabel: `${startDate} to ${endDate}`,
    metrics: [
      {
        label: 'Total conversations',
        value: String(totalChats),
        note: `Preview range (${days} ${days === 1 ? 'day' : 'days'})`,
      },
      {
        label: 'Automated resolution',
        value: '82%',
        note: `${resolvedChats} resolved by AI`,
      },
      {
        label: 'Qualified leads',
        value: String(leadsCount),
        note: '12.6% chat-to-lead rate',
      },
      {
        label: 'Median first reply',
        value: '2s',
        note: 'Instant widget greeting',
      },
    ],
    topics: [
      {
        topic: 'Pricing & Billing Questions',
        share: 40,
        count: `${Math.round(totalChats * 0.4)} chats`,
      },
      {
        topic: 'Product Setup & Onboarding',
        share: 30,
        count: `${Math.round(totalChats * 0.3)} chats`,
      },
      {
        topic: 'Demo & Sales Requests',
        share: 18,
        count: `${Math.round(totalChats * 0.18)} chats`,
      },
      {
        topic: 'Account & Policy Inquiries',
        share: 12,
        count: `${Math.max(1, totalChats - Math.round(totalChats * 0.88))} chats`,
      },
    ],
  };
}

export function AnalyticsPage() {
  const { workspace, isLiveWorkspace } = useAuth();
  const [timeframe, setTimeframe] = useState<Timeframe>('7d');
  const [startDate, setStartDate] = useState(() =>
    toLocalDateInputValue(new Date(Date.now() - 13 * 86400000))
  );
  const [endDate, setEndDate] = useState(() => toLocalDateInputValue(new Date()));

  const [liveSnapshot, setLiveSnapshot] = useState<AnalyticsSnapshot | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const customDateError = useMemo(() => {
    if (timeframe !== 'custom') return null;
    if (!startDate || !endDate) {
      return 'Select both start and end dates.';
    }
    if (startDate > endDate) {
      return 'Start date must be on or before end date.';
    }
    return null;
  }, [endDate, startDate, timeframe]);

  useEffect(() => {
    if (!isLiveWorkspace || !workspace?.id) {
      setLiveSnapshot(null);
      return;
    }
    if (timeframe === 'custom' && customDateError) {
      setLiveSnapshot(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    const range =
      timeframe === 'custom'
        ? { timeframe: 'custom' as const, startDate, endDate }
        : timeframe;

    getAnalyticsSnapshot(workspace.id, range)
      .then((res) => {
        if (cancelled) return;
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          setLiveSnapshot(null);
          return;
        }
        setLiveSnapshot(res.snapshot);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    customDateError,
    endDate,
    isLiveWorkspace,
    startDate,
    timeframe,
    workspace?.id,
  ]);

  const snapshot = useMemo(() => {
    if (isLiveWorkspace) return liveSnapshot;
    if (timeframe === 'custom') {
      return buildDemoCustomSnapshot(startDate, endDate);
    }
    return DEMO_ANALYTICS_DATA[timeframe];
  }, [endDate, isLiveWorkspace, liveSnapshot, startDate, timeframe]);

  const handleExport = () => {
    if (customDateError) {
      setFeedback({
        variant: 'warning',
        message: customDateError,
      });
      return;
    }

    if (!snapshot) {
      setFeedback({
        variant: 'warning',
        message:
          'No analytics data is recorded in this date range to export yet.',
      });
      return;
    }

    const periodLabel =
      snapshot.dateRangeLabel ??
      (timeframe === '7d'
        ? 'Last 7 days'
        : timeframe === '30d'
          ? 'Last 30 days'
          : `${startDate} to ${endDate}`);

    const lines: string[] = [
      ['Report', 'VIRELEO Assist Analytics Summary'].map(escapeCsvCell).join(','),
      ['Workspace', workspace?.name ?? 'Vireleo Demo Co.']
        .map(escapeCsvCell)
        .join(','),
      ['Mode', isLiveWorkspace ? 'Supabase Live' : 'Demo Preview']
        .map(escapeCsvCell)
        .join(','),
      ['Date Range', periodLabel].map(escapeCsvCell).join(','),
      ['Exported At', new Date().toISOString()].map(escapeCsvCell).join(','),
      '',
      ['Metric', 'Value', 'Notes'].map(escapeCsvCell).join(','),
      ...snapshot.metrics.map((m) =>
        [m.label, m.value, m.note].map(escapeCsvCell).join(',')
      ),
      '',
      [
        isLiveWorkspace ? 'Channel / Source' : 'Inquiry Topic',
        'Volume',
        'Share (%)',
      ]
        .map(escapeCsvCell)
        .join(','),
      ...snapshot.topics.map((t) =>
        [t.topic, t.count, `${t.share}%`].map(escapeCsvCell).join(',')
      ),
    ];

    const csvContent = lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const suffix =
      timeframe === 'custom' ? `${startDate}_to_${endDate}` : timeframe;
    const filename = `vireleo-analytics-${suffix}.csv`;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setFeedback({
      variant: 'success',
      message: isLiveWorkspace
        ? `Exported ${filename} from your workspace analytics.`
        : `Exported ${filename} from demo preview analytics.`,
    });
  };

  return (
    <PageContainer
      title="Analytics"
      description="Track conversation volume, automated resolution rates, and lead conversion at a glance."
      action={
        <Button
          variant="primary"
          size="md"
          leadingIcon={<Download className="w-4 h-4" aria-hidden="true" />}
          onClick={handleExport}
        >
          Export Summary
        </Button>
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
        ) : customDateError ? (
          <AlertBanner variant="warning" message={customDateError} />
        ) : null}

        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
              {(
                [
                  { key: '7d', label: 'Last 7 days' },
                  { key: '30d', label: 'Last 30 days' },
                  { key: 'custom', label: 'Custom range' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setTimeframe(tab.key);
                    setFeedback(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    timeframe === tab.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-500">
              {isLiveWorkspace
                ? isLoading
                  ? 'Loading workspace analytics...'
                  : 'Connected workspace analytics'
                : 'Illustrative performance metrics'}
            </span>
          </div>

          {timeframe === 'custom' ? (
            <div className="flex flex-wrap items-end gap-3 bg-white border border-slate-200/90 rounded-lg p-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="analytics-start-date"
                  className="block text-xs font-medium text-slate-600"
                >
                  Start date
                </label>
                <TextInput
                  id="analytics-start-date"
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setFeedback(null);
                  }}
                  className="min-h-[38px] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="analytics-end-date"
                  className="block text-xs font-medium text-slate-600"
                >
                  End date
                </label>
                <TextInput
                  id="analytics-end-date"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setFeedback(null);
                  }}
                  className="min-h-[38px] text-xs"
                />
              </div>
            </div>
          ) : null}
        </div>

        {!snapshot ? (
          <EmptyState
            icon={<BarChart3 className="w-5 h-5" aria-hidden="true" />}
            status={{
              variant: 'pending',
              label:
                timeframe === 'custom'
                  ? 'No data in custom range'
                  : 'No live activity yet',
            }}
            title={
              timeframe === 'custom'
                ? 'No analytics recorded for this custom range'
                : 'No analytics recorded for this period yet'
            }
            description={
              timeframe === 'custom'
                ? 'No conversations or leads were recorded between the selected dates. Adjust the date range or switch back to 7-day or 30-day metrics.'
                : 'Metrics will populate automatically as customer conversations and leads are recorded in your workspace.'
            }
            actions={
              timeframe === 'custom' ? (
                <Button variant="secondary" onClick={() => setTimeframe('7d')}>
                  View Last 7 Days
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {snapshot.metrics.map((metric) => (
                <Card key={metric.label} padding="md">
                  <p className="text-xs font-medium text-slate-500">
                    {metric.label}
                  </p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums font-display">
                    {metric.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{metric.note}</p>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader className="mb-5">
                <CardTitle>
                  {isLiveWorkspace
                    ? 'Conversations by channel'
                    : 'Top customer inquiry topics'}
                </CardTitle>
                <CardDescription>
                  Distribution of questions handled during the selected period.
                </CardDescription>
              </CardHeader>

              <div className="space-y-4">
                {snapshot.topics.map((item) => (
                  <div key={item.topic} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-4 text-sm">
                      <span className="font-medium text-slate-800">
                        {item.topic}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums shrink-0">
                        {item.count} · {item.share}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0B162C]"
                        style={{ width: `${item.share}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}
      </div>
    </PageContainer>
  );
}
