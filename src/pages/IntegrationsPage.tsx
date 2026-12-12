import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Code2,
  Copy,
  Globe,
  Headphones,
  MessageSquare,
  Plug,
  ShoppingBag,
} from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusIndicator, type StatusVariant } from '../components/ui/StatusIndicator';
import { WorkspaceStatusBanner } from '../components/ui/WorkspaceStatusBanner';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_INTEGRATION_CATALOG,
  type IntegrationRecord,
  type IntegrationState,
  listIntegrations,
  upsertIntegrationState,
} from '../services/workspaceService';

interface IntegrationDisplayItem extends IntegrationRecord {
  icon: typeof Globe;
}

const PROVIDER_ICON_MAP: Record<string, typeof Globe> = {
  widget: Globe,
  slack: MessageSquare,
  hubspot: Plug,
  shopify: ShoppingBag,
  zendesk: Headphones,
  calendar: Calendar,
};

const DEMO_INTEGRATIONS: IntegrationDisplayItem[] = DEFAULT_INTEGRATION_CATALOG.map(
  (item) => ({
    id: `int-${item.providerKey}`,
    ...item,
    state:
      item.providerKey === 'slack'
        ? 'connected'
        : item.providerKey === 'hubspot'
          ? 'attention'
          : item.state,
    icon: PROVIDER_ICON_MAP[item.providerKey] ?? Plug,
  })
);

const STATE_META: Record<
  IntegrationState,
  { label: string; variant: StatusVariant }
> = {
  connected: { label: 'Connected', variant: 'active' },
  available: { label: 'Available', variant: 'inactive' },
  attention: { label: 'Reconnect needed', variant: 'warning' },
};

export function IntegrationsPage() {
  const { workspace, workspaceRole, isDemoMode, isLiveWorkspace } = useAuth();
  const canManageIntegrations =
    isDemoMode || (isLiveWorkspace && workspaceRole === 'Admin');

  const [items, setItems] = useState<IntegrationDisplayItem[]>(DEMO_INTEGRATIONS);
  const [filter, setFilter] = useState<'all' | 'connected' | 'available'>('all');
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'warning' | 'info' | 'error';
    message: string;
  } | null>(null);

  const embedSnippet = `<script src="https://cdn.vireleo.example/widget.js" data-workspace="${
    workspace?.id ?? 'vireleo-assist'
  }" async></script>`;

  useEffect(() => {
    if (!isLiveWorkspace || !workspace?.id) {
      setItems(DEMO_INTEGRATIONS);
      setFeedback(null);
      return;
    }

    let cancelled = false;
    listIntegrations(workspace.id).then((res) => {
      if (cancelled) return;
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
      setItems(
        res.integrations.map((item) => ({
          ...item,
          icon: PROVIDER_ICON_MAP[item.providerKey] ?? Plug,
        }))
      );
    });

    return () => {
      cancelled = true;
    };
  }, [isLiveWorkspace, workspace?.id]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === 'connected') {
        return item.state === 'connected' || item.state === 'attention';
      }
      if (filter === 'available') {
        return item.state === 'available';
      }
      return true;
    });
  }, [items, filter]);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard?.writeText(embedSnippet);
      setFeedback({
        variant: 'success',
        message: 'Website widget snippet copied to clipboard.',
      });
    } catch {
      setFeedback({
        variant: 'info',
        message: 'Website widget snippet is shown below for manual copying.',
      });
    }
  };

  const handleToggleConnection = async (target: IntegrationDisplayItem) => {
    if (!canManageIntegrations) return;
    const nextState: IntegrationState =
      target.state === 'connected' ? 'available' : 'connected';

    if (isLiveWorkspace && workspace?.id) {
      const res = await upsertIntegrationState(workspace.id, target, nextState);
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
    }

    setItems((prev) =>
      prev.map((item) =>
        item.id === target.id ? { ...item, state: nextState } : item
      )
    );

    setFeedback({
      variant: nextState === 'connected' ? 'success' : 'warning',
      message: isLiveWorkspace
        ? nextState === 'connected'
          ? `${target.name} connected to your workspace.`
          : `${target.name} disconnected from your workspace.`
        : nextState === 'connected'
          ? `${target.name} connected in local workspace preview.`
          : `${target.name} disconnected from local workspace preview.`,
    });
  };

  return (
    <PageContainer
      title="Integrations"
      description="Connect your website chat widget and third-party business tools to VIRELEO Assist."
      action={
        <Button
          variant="primary"
          size="md"
          leadingIcon={<Copy className="w-4 h-4" aria-hidden="true" />}
          onClick={handleCopySnippet}
        >
          Copy Website Snippet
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
        ) : isLiveWorkspace && !canManageIntegrations ? (
          <AlertBanner
            variant="info"
            title="Read-only access"
            message={`Your ${workspaceRole ?? 'current'} role can view workspace integrations. Only workspace Admins can connect or disconnect tools.`}
          />
        ) : null}

        {/* Embed snippet card */}
        <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Code2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>Website installation snippet</span>
            </div>
            <p className="text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 overflow-x-auto">
              {embedSnippet}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopySnippet}
            className="shrink-0"
          >
            Copy Code
          </Button>
        </Card>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(
            [
              { key: 'all', label: 'All integrations' },
              { key: 'connected', label: 'Connected' },
              { key: 'available', label: 'Available' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredItems.length === 0 ? (
          <EmptyState
            icon={<Plug className="w-5 h-5" aria-hidden="true" />}
            title="No integrations in this filter"
            description="Switch back to view all available website and CRM integrations."
            actions={
              <Button variant="secondary" onClick={() => setFilter('all')}>
                Show All Integrations
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const Icon = item.icon;
              const statusMeta = STATE_META[item.state];
              const isConnected = item.state === 'connected';
              return (
                <Card
                  key={item.id}
                  className="flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <span className="w-10 h-10 rounded-lg bg-slate-100 text-[#0B162C] inline-flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <StatusIndicator
                        variant={statusMeta.variant}
                        label={statusMeta.label}
                        className="text-xs"
                      />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.category}
                      </p>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-end">
                    {canManageIntegrations ? (
                      <Button
                        variant={isConnected ? 'secondary' : 'primary'}
                        size="sm"
                        onClick={() => handleToggleConnection(item)}
                      >
                        {item.state === 'attention'
                          ? 'Reconnect'
                          : isConnected
                            ? 'Disconnect'
                            : 'Connect'}
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-400 py-1.5">
                        Admin access required
                      </span>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
