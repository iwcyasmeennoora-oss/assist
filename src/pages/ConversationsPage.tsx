import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, MessageSquare, Search, Send } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, TextInput, Textarea } from '../components/ui/FormField';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { WorkspaceStatusBanner } from '../components/ui/WorkspaceStatusBanner';
import { useAuth } from '../context/AuthContext';
import {
  type ChatMessage,
  type ConversationThread,
  type ThreadStatus,
  formatRelativeTime,
  getConversationThread,
  listConversations,
  sendConversationReply,
  subscribeToWorkspaceInbox,
  toggleConversationStatus,
} from '../services/workspaceService';

const INITIAL_THREADS: ConversationThread[] = [
  {
    id: 'conv-1',
    visitorName: 'Marcus Chen',
    visitorEmail: 'marcus@northwindlabs.com',
    channel: 'Pricing Page',
    status: 'needs_reply',
    updatedAt: '12 min ago',
    messages: [
      {
        id: 'm-1',
        sender: 'visitor',
        author: 'Marcus Chen',
        text: 'Hi, do you support annual invoicing for teams with 15+ seats?',
        time: '10:14 AM',
      },
      {
        id: 'm-2',
        sender: 'assistant',
        author: 'VIRELEO Assistant',
        text: 'Yes, annual invoicing is available on our Growth and Enterprise plans. Would you like a specialist to send a custom quote?',
        time: '10:14 AM',
      },
      {
        id: 'm-3',
        sender: 'visitor',
        author: 'Marcus Chen',
        text: 'Yes please, we need SOC 2 documentation included with the quote.',
        time: '10:16 AM',
      },
    ],
  },
  {
    id: 'conv-2',
    visitorName: 'Claire Bennett',
    visitorEmail: 'claire@brightline.co',
    channel: 'Help Center',
    status: 'resolved',
    updatedAt: '44 min ago',
    messages: [
      {
        id: 'm-4',
        sender: 'visitor',
        author: 'Claire Bennett',
        text: 'Where can I update our support email address?',
        time: '9:38 AM',
      },
      {
        id: 'm-5',
        sender: 'assistant',
        author: 'VIRELEO Assistant',
        text: 'You can update your default support email anytime under Settings > Workspace Preferences.',
        time: '9:38 AM',
      },
    ],
  },
  {
    id: 'conv-3',
    visitorName: 'David Alvarez',
    visitorEmail: 'david@alvarezstudio.io',
    channel: 'Home Widget',
    status: 'resolved',
    updatedAt: 'Yesterday',
    messages: [
      {
        id: 'm-6',
        sender: 'visitor',
        author: 'David Alvarez',
        text: 'How long does website widget installation take?',
        time: 'Yesterday',
      },
      {
        id: 'm-7',
        sender: 'assistant',
        author: 'VIRELEO Assistant',
        text: 'Installing the VIRELEO Assist widget takes under five minutes by pasting a single snippet before your closing body tag.',
        time: 'Yesterday',
      },
    ],
  },
];

function toTimestampMs(iso?: string): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function sortThreadsByUpdatedDesc(
  threads: ConversationThread[]
): ConversationThread[] {
  return [...threads].sort(
    (a, b) => toTimestampMs(b.updatedAtIso) - toTimestampMs(a.updatedAtIso)
  );
}

function upsertMessageList(
  messages: ChatMessage[],
  incoming: ChatMessage
): ChatMessage[] {
  const existingIndex = messages.findIndex((m) => m.id === incoming.id);
  if (existingIndex !== -1) {
    return messages.map((m, idx) =>
      idx === existingIndex ? { ...m, ...incoming } : m
    );
  }

  const next = [...messages, incoming];
  if (next.every((m) => Boolean(m.createdAtIso))) {
    next.sort(
      (a, b) => toTimestampMs(a.createdAtIso) - toTimestampMs(b.createdAtIso)
    );
  }
  return next;
}

function upsertThreadRecord(
  threads: ConversationThread[],
  incoming: ConversationThread
): ConversationThread[] {
  const existingIndex = threads.findIndex((t) => t.id === incoming.id);
  if (existingIndex === -1) {
    return sortThreadsByUpdatedDesc([incoming, ...threads]);
  }

  const updated = threads.map((existing, idx) => {
    if (idx !== existingIndex) return existing;
    let mergedMessages = existing.messages;
    for (const msg of incoming.messages) {
      mergedMessages = upsertMessageList(mergedMessages, msg);
    }
    return {
      ...existing,
      visitorName: incoming.visitorName,
      visitorEmail: incoming.visitorEmail,
      channel: incoming.channel,
      status: incoming.status,
      updatedAt: incoming.updatedAt,
      updatedAtIso: incoming.updatedAtIso ?? existing.updatedAtIso,
      messages: mergedMessages,
    };
  });

  return sortThreadsByUpdatedDesc(updated);
}

export function ConversationsPage() {
  const {
    user,
    workspace,
    workspaceRole,
    isAuthenticated,
    isDemoMode,
    isLiveWorkspace,
    isPasswordRecovery,
  } = useAuth();
  const canOperateConversations =
    isDemoMode ||
    (isLiveWorkspace &&
      (workspaceRole === 'Admin' || workspaceRole === 'Support Agent'));
  const liveRealtimeEnabled =
    isLiveWorkspace &&
    isAuthenticated &&
    !isDemoMode &&
    !isPasswordRecovery &&
    Boolean(workspace?.id);

  const [threads, setThreads] = useState<ConversationThread[]>(INITIAL_THREADS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_THREADS[0].id);
  const [filter, setFilter] = useState<'all' | ThreadStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [realtimeNotice, setRealtimeNotice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const knownThreadIdsRef = useRef<Set<string>>(
    new Set(INITIAL_THREADS.map((t) => t.id))
  );

  useEffect(() => {
    knownThreadIdsRef.current = new Set(threads.map((t) => t.id));
  }, [threads]);

  useEffect(() => {
    if (!liveRealtimeEnabled || !workspace?.id) {
      knownThreadIdsRef.current = new Set(INITIAL_THREADS.map((t) => t.id));
      setThreads(INITIAL_THREADS);
      setSelectedId(INITIAL_THREADS[0].id);
      setReplyDraft('');
      setRealtimeNotice(null);
      setFeedback(null);
      return;
    }

    let cancelled = false;
    let hasDisconnected = false;
    const activeWorkspaceId = workspace.id;
    const pendingHydrations = new Set<string>();

    const applyThreadsSnapshot = (nextThreads: ConversationThread[]) => {
      knownThreadIdsRef.current = new Set(nextThreads.map((t) => t.id));
      setThreads(nextThreads);
      setSelectedId((prev) =>
        prev && nextThreads.some((t) => t.id === prev)
          ? prev
          : (nextThreads[0]?.id ?? '')
      );
    };

    const syncAllConversations = async () => {
      const res = await listConversations(activeWorkspaceId);
      if (cancelled) return;
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
      applyThreadsSnapshot(res.threads);
    };

    const hydrateSingleConversation = async (conversationId: string) => {
      if (pendingHydrations.has(conversationId)) return;
      pendingHydrations.add(conversationId);
      try {
        const res = await getConversationThread(
          activeWorkspaceId,
          conversationId
        );
        if (cancelled || !res.thread) return;
        const hydrated = res.thread;
        knownThreadIdsRef.current.add(hydrated.id);
        setThreads((prev) => upsertThreadRecord(prev, hydrated));
        setSelectedId((prev) => prev || hydrated.id);
      } finally {
        pendingHydrations.delete(conversationId);
      }
    };

    void syncAllConversations();

    const unsubscribe = subscribeToWorkspaceInbox(activeWorkspaceId, {
      onStatusChange: (status, errMessage) => {
        if (cancelled) return;
        if (status === 'connected') {
          setRealtimeNotice(null);
          if (hasDisconnected) {
            hasDisconnected = false;
            void syncAllConversations();
          }
          return;
        }
        if (status === 'reconnecting' || status === 'error') {
          hasDisconnected = true;
          setRealtimeNotice(
            errMessage
              ? `Live inbox updates interrupted (${errMessage}). Reconnecting...`
              : 'Live inbox updates temporarily interrupted. Reconnecting...'
          );
        }
      },
      onEvent: (event) => {
        if (cancelled) return;

        if (event.type === 'conversation_upsert') {
          const isNewThread = !knownThreadIdsRef.current.has(event.thread.id);
          knownThreadIdsRef.current.add(event.thread.id);
          setThreads((prev) => upsertThreadRecord(prev, event.thread));
          setSelectedId((prev) => prev || event.thread.id);
          if (isNewThread) {
            void hydrateSingleConversation(event.thread.id);
          }
          return;
        }

        if (event.type === 'conversation_delete') {
          knownThreadIdsRef.current.delete(event.conversationId);
          setThreads((prev) =>
            prev.filter((item) => item.id !== event.conversationId)
          );
          setSelectedId((prev) =>
            prev === event.conversationId ? '' : prev
          );
          return;
        }

        if (event.type === 'message_upsert') {
          if (!knownThreadIdsRef.current.has(event.conversationId)) {
            void hydrateSingleConversation(event.conversationId);
            return;
          }

          setThreads((prev) => {
            const existsInState = prev.some(
              (item) => item.id === event.conversationId
            );
            if (!existsInState) return prev;

            const updated = prev.map((item) => {
              if (item.id !== event.conversationId) return item;
              const nextIso =
                toTimestampMs(event.createdAtIso) >=
                toTimestampMs(item.updatedAtIso)
                  ? event.createdAtIso
                  : item.updatedAtIso;
              return {
                ...item,
                updatedAt: formatRelativeTime(nextIso ?? event.createdAtIso),
                updatedAtIso: nextIso,
                messages: upsertMessageList(item.messages, event.message),
              };
            });

            return sortThreadsByUpdatedDesc(updated);
          });
          return;
        }

        if (event.type === 'message_delete') {
          setThreads((prev) =>
            prev.map((item) => {
              if (
                event.conversationId &&
                item.id !== event.conversationId
              ) {
                return item;
              }
              if (!item.messages.some((m) => m.id === event.messageId)) {
                return item;
              }
              return {
                ...item,
                messages: item.messages.filter(
                  (m) => m.id !== event.messageId
                ),
              };
            })
          );
        }
      },
    });

    return () => {
      cancelled = true;
      pendingHydrations.clear();
      unsubscribe();
    };
  }, [liveRealtimeEnabled, workspace?.id]);

  const filteredThreads = useMemo(() => {
    return threads.filter((thread) => {
      const matchesFilter = filter === 'all' || thread.status === filter;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        thread.visitorName.toLowerCase().includes(query) ||
        thread.visitorEmail.toLowerCase().includes(query) ||
        thread.messages.some((m) => m.text.toLowerCase().includes(query));
      return matchesFilter && matchesQuery;
    });
  }, [threads, filter, searchQuery]);

  const activeThread =
    filteredThreads.find((t) => t.id === selectedId) ?? filteredThreads[0] ?? null;

  const handleToggleResolve = async () => {
    if (!activeThread || !canOperateConversations) return;
    const nextStatus: ThreadStatus =
      activeThread.status === 'resolved' ? 'needs_reply' : 'resolved';

    if (isLiveWorkspace && workspace?.id) {
      setIsUpdating(true);
      try {
        const res = await toggleConversationStatus(
          workspace.id,
          activeThread.id,
          nextStatus
        );
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
      } finally {
        setIsUpdating(false);
      }
    }

    const updatedAtIso = new Date().toISOString();
    setThreads((prev) =>
      prev.map((item) =>
        item.id === activeThread.id
          ? {
              ...item,
              status: nextStatus,
              updatedAt: 'Just now',
              updatedAtIso,
            }
          : item
      )
    );

    setFeedback({
      variant: 'success',
      message:
        nextStatus === 'resolved'
          ? `Conversation with ${activeThread.visitorName} marked as resolved.`
          : `Conversation with ${activeThread.visitorName} reopened for follow-up.`,
    });
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !canOperateConversations) return;

    if (!replyDraft.trim()) {
      setFeedback({
        variant: 'error',
        message: 'Write a reply message before sending.',
      });
      return;
    }

    const authorName = user?.fullName || 'You';
    const nowIso = new Date().toISOString();
    let createdMessage: ChatMessage = {
      id: `m-${Date.now()}`,
      sender: 'agent',
      author: authorName,
      text: replyDraft.trim(),
      time: 'Just now',
      createdAtIso: nowIso,
    };

    if (isLiveWorkspace && workspace?.id) {
      setIsUpdating(true);
      try {
        const res = await sendConversationReply({
          workspaceId: workspace.id,
          conversationId: activeThread.id,
          author: authorName,
          body: replyDraft.trim(),
        });
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
        if (res.message) {
          createdMessage = res.message;
        }
      } finally {
        setIsUpdating(false);
      }
    }

    setThreads((prev) =>
      sortThreadsByUpdatedDesc(
        prev.map((item) =>
          item.id === activeThread.id
            ? {
                ...item,
                updatedAt: 'Just now',
                updatedAtIso: createdMessage.createdAtIso ?? nowIso,
                messages: upsertMessageList(item.messages, createdMessage),
              }
            : item
        )
      )
    );
    setReplyDraft('');
    setFeedback({
      variant: 'success',
      message: isLiveWorkspace
        ? `Reply sent to ${activeThread.visitorName}'s thread.`
        : `Reply added to ${activeThread.visitorName}'s thread (demo preview).`,
    });
  };

  const handleResetFilters = () => {
    setFilter('all');
    setSearchQuery('');
  };

  return (
    <PageContainer
      title="Conversations"
      description="Review automated customer chats, filter threads needing attention, and send team replies."
      action={
        activeThread ? (
          canOperateConversations ? (
            <Button
              variant="primary"
              size="md"
              disabled={isUpdating}
              leadingIcon={<CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
              onClick={handleToggleResolve}
            >
              {activeThread.status === 'resolved'
                ? 'Reopen Thread'
                : 'Mark Resolved'}
            </Button>
          ) : undefined
        ) : (
          <Button variant="secondary" size="md" onClick={handleResetFilters}>
            Reset Filters
          </Button>
        )
      }
    >
      <div className="space-y-5">
        <WorkspaceStatusBanner />

        {realtimeNotice ? (
          <AlertBanner
            variant="warning"
            message={realtimeNotice}
            onDismiss={() => setRealtimeNotice(null)}
          />
        ) : null}

        {feedback ? (
          <AlertBanner
            variant={feedback.variant}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {/* Filter & Search bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'needs_reply', label: 'Needs reply' },
                { key: 'resolved', label: 'Resolved' },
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

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <TextInput
              aria-label="Search conversations"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search visitor or message..."
              className="pl-9 min-h-[38px]"
            />
          </div>
        </div>

        {filteredThreads.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="w-5 h-5" aria-hidden="true" />}
            title={
              threads.length === 0
                ? 'No conversations recorded yet'
                : 'No matching conversations'
            }
            description={
              threads.length === 0
                ? 'Customer widget conversations will appear here as soon as visitors start chatting with your assistant.'
                : 'No customer threads match your current filter or search term. Clear your filters to view all conversations.'
            }
            actions={
              threads.length > 0 ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Clear Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Thread list */}
            <Card padding="none" className="lg:col-span-5 overflow-hidden">
              <ul className="divide-y divide-slate-100">
                {filteredThreads.map((thread) => {
                  const isSelected = activeThread?.id === thread.id;
                  const lastMessage = thread.messages[thread.messages.length - 1];
                  return (
                    <li key={thread.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(thread.id)}
                        className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-teal-50/60'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {thread.visitorName}
                          </span>
                          <span className="text-xs text-slate-500 tabular-nums shrink-0">
                            {thread.updatedAt}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-600 line-clamp-1">
                          {lastMessage?.text ?? 'No messages yet'}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-500">
                            {thread.channel}
                          </span>
                          <StatusIndicator
                            variant={
                              thread.status === 'resolved' ? 'active' : 'warning'
                            }
                            label={
                              thread.status === 'resolved'
                                ? 'Resolved'
                                : 'Needs reply'
                            }
                            className="text-xs"
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>

            {/* Selected conversation detail */}
            {activeThread ? (
              <Card padding="none" className="lg:col-span-7 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-slate-900 truncate">
                      {activeThread.visitorName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span>{activeThread.visitorEmail || 'Visitor'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeThread.channel}</span>
                    </div>
                  </div>
                  <StatusIndicator
                    variant={
                      activeThread.status === 'resolved' ? 'active' : 'warning'
                    }
                    label={
                      activeThread.status === 'resolved'
                        ? 'Resolved'
                        : 'Needs reply'
                    }
                  />
                </div>

                <div className="p-5 space-y-4 bg-slate-50/40 max-h-[360px] overflow-y-auto">
                  {activeThread.messages.map((message) => {
                    const isVisitor = message.sender === 'visitor';
                    return (
                      <div
                        key={message.id}
                        className={`flex flex-col ${
                          isVisitor ? 'items-start' : 'items-end'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                          <span className="font-medium text-slate-700">
                            {message.author}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{message.time}</span>
                        </div>
                        <div
                          className={`rounded-xl px-3.5 py-2.5 text-sm leading-relaxed max-w-[85%] ${
                            isVisitor
                              ? 'bg-white border border-slate-200 text-slate-800'
                              : 'bg-[#0B162C] text-white'
                          }`}
                        >
                          {message.text}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSendReply}
                  className="p-4 border-t border-slate-200/80 bg-white space-y-3"
                >
                  <FormField id="conversation-reply" label="Reply to visitor">
                    <Textarea
                      id="conversation-reply"
                      rows={2}
                      value={replyDraft}
                      disabled={!canOperateConversations}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder={
                        canOperateConversations
                          ? 'Write a helpful response...'
                          : 'Read-only access for Viewer role'
                      }
                      className="min-h-[72px]"
                    />
                  </FormField>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      {isLiveWorkspace
                        ? canOperateConversations
                          ? 'Saved directly to workspace inbox'
                          : 'Read-only access (Viewer role)'
                        : 'Local workspace preview'}
                    </span>
                    {canOperateConversations ? (
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={isUpdating}
                        leadingIcon={<Send className="w-3.5 h-3.5" aria-hidden="true" />}
                      >
                        {isUpdating ? 'Sending...' : 'Send Reply'}
                      </Button>
                    ) : null}
                  </div>
                </form>
              </Card>
            ) : null}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
