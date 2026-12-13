import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Bot, Check, Pause, Play, Send } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card';
import {
  FormField,
  SelectInput,
  TextInput,
  Textarea,
} from '../components/ui/FormField';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { WorkspaceStatusBanner } from '../components/ui/WorkspaceStatusBanner';
import { useAuth } from '../context/AuthContext';
import {
  type ChatbotConfigRecord,
  type ChatbotUsedArticle,
  generateWorkspaceChatbotReply,
  getChatbotConfig,
  saveChatbotConfig,
} from '../services/workspaceService';

const SAMPLE_PROMPTS = [
  'What are your pricing plans?',
  'How do I book a product demo?',
  'What is your refund policy?',
];

const SAMPLE_REPLIES: Record<string, string> = {
  'What are your pricing plans?':
    'We offer Starter, Growth, and Enterprise plans with monthly or annual billing. Would you like me to share a summary or connect you with sales?',
  'How do I book a product demo?':
    'I can help schedule a walkthrough right away. Share your work email and preferred time window, and our team will confirm.',
  'What is your refund policy?':
    'All annual and monthly subscriptions include a 14-day review window. You can view the full policy inside our Knowledge Base.',
};

const DEFAULT_CHATBOT_CONFIG: ChatbotConfigRecord = {
  assistantName: 'VIRELEO Support Assistant',
  greeting:
    'Hello! Welcome to VIRELEO. How can I help you with our product or pricing today?',
  tone: 'professional',
  fallbackMessage:
    'Thanks for your question. Leave your email below and a specialist will follow up shortly.',
  primaryGoal: 'both',
  isActive: true,
};

export function ChatbotPage() {
  const { workspace, workspaceRole, isDemoMode, isLiveWorkspace } = useAuth();
  const canManageChatbot =
    isDemoMode || (isLiveWorkspace && workspaceRole === 'Admin');

  const [assistantName, setAssistantName] = useState(
    DEFAULT_CHATBOT_CONFIG.assistantName
  );
  const [greeting, setGreeting] = useState(DEFAULT_CHATBOT_CONFIG.greeting);
  const [tone, setTone] = useState<ChatbotConfigRecord['tone']>(
    DEFAULT_CHATBOT_CONFIG.tone
  );
  const [fallbackMessage, setFallbackMessage] = useState(
    DEFAULT_CHATBOT_CONFIG.fallbackMessage
  );
  const [primaryGoal, setPrimaryGoal] = useState<
    ChatbotConfigRecord['primaryGoal']
  >(DEFAULT_CHATBOT_CONFIG.primaryGoal);
  const [isActive, setIsActive] = useState(DEFAULT_CHATBOT_CONFIG.isActive);
  const [selectedPrompt, setSelectedPrompt] = useState<string>(SAMPLE_PROMPTS[0]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [liveQuestion, setLiveQuestion] = useState<string | null>(null);
  const [liveReply, setLiveReply] = useState<string | null>(null);
  const [liveUsedArticles, setLiveUsedArticles] = useState<
    ChatbotUsedArticle[]
  >([]);
  const [liveReplyLoading, setLiveReplyLoading] = useState(false);
  const [liveReplyError, setLiveReplyError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const previewRequestIdRef = useRef(0);

  useEffect(() => {
    previewRequestIdRef.current += 1;
    setCustomPrompt('');
    setLiveQuestion(null);
    setLiveReply(null);
    setLiveUsedArticles([]);
    setLiveReplyLoading(false);
    setLiveReplyError(null);

    if (!isLiveWorkspace || !workspace?.id) {
      setAssistantName(DEFAULT_CHATBOT_CONFIG.assistantName);
      setGreeting(DEFAULT_CHATBOT_CONFIG.greeting);
      setTone(DEFAULT_CHATBOT_CONFIG.tone);
      setFallbackMessage(DEFAULT_CHATBOT_CONFIG.fallbackMessage);
      setPrimaryGoal(DEFAULT_CHATBOT_CONFIG.primaryGoal);
      setIsActive(DEFAULT_CHATBOT_CONFIG.isActive);
      setFeedback(null);
      return;
    }

    let cancelled = false;
    getChatbotConfig(workspace.id).then((res) => {
      if (cancelled || !res.config) return;
      setAssistantName(res.config.assistantName);
      setGreeting(res.config.greeting);
      setTone(res.config.tone);
      setFallbackMessage(res.config.fallbackMessage);
      setPrimaryGoal(res.config.primaryGoal);
      setIsActive(res.config.isActive);
    });

    return () => {
      cancelled = true;
    };
  }, [isLiveWorkspace, workspace?.id]);

  const runPreviewPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    if (SAMPLE_PROMPTS.includes(trimmed)) {
      setSelectedPrompt(trimmed);
    }

    if (!isLiveWorkspace || !workspace?.id) {
      return;
    }

    const requestId = ++previewRequestIdRef.current;
    setLiveQuestion(trimmed);
    setLiveReply(null);
    setLiveUsedArticles([]);
    setLiveReplyError(null);
    setLiveReplyLoading(true);

    try {
      const result = await generateWorkspaceChatbotReply({
        workspaceId: workspace.id,
        message: trimmed,
      });

      if (previewRequestIdRef.current !== requestId) {
        return;
      }

      if (result.error || !result.reply) {
        setLiveReplyError(
          result.error ?? 'Unable to generate an AI response right now.'
        );
        return;
      }

      setLiveReply(result.reply);
      setLiveUsedArticles(result.usedArticles);
    } catch (err) {
      if (previewRequestIdRef.current !== requestId) {
        return;
      }
      setLiveReplyError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to reach the AI assistant right now.'
      );
    } finally {
      if (previewRequestIdRef.current === requestId) {
        setLiveReplyLoading(false);
      }
    }
  };

  const handleCustomPromptSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim() || liveReplyLoading) return;
    const question = customPrompt.trim();
    setCustomPrompt('');
    void runPreviewPrompt(question);
  };

  const handleSave = async () => {
    if (!canManageChatbot) return;

    if (!assistantName.trim() || !greeting.trim()) {
      setFeedback({
        variant: 'error',
        message: 'Assistant name and welcome greeting are required before saving.',
      });
      return;
    }

    if (isLiveWorkspace && workspace?.id) {
      setIsSaving(true);
      try {
        const result = await saveChatbotConfig(workspace.id, {
          assistantName,
          greeting,
          tone,
          fallbackMessage,
          primaryGoal,
          isActive,
        });
        if (result.error) {
          setFeedback({
            variant: 'error',
            message: result.error,
          });
          return;
        }
        setFeedback({
          variant: 'success',
          message: 'Chatbot configuration saved to your workspace.',
        });
      } finally {
        setIsSaving(false);
      }
      return;
    }

    setFeedback({
      variant: 'success',
      message: 'Chatbot configuration updated in local workspace preview.',
    });
  };

  const handleToggleStatus = async () => {
    if (!canManageChatbot) return;

    const nextState = !isActive;
    setIsActive(nextState);

    if (isLiveWorkspace && workspace?.id) {
      setIsSaving(true);
      try {
        const result = await saveChatbotConfig(workspace.id, {
          assistantName: assistantName.trim() || DEFAULT_CHATBOT_CONFIG.assistantName,
          greeting: greeting.trim() || DEFAULT_CHATBOT_CONFIG.greeting,
          tone,
          fallbackMessage,
          primaryGoal,
          isActive: nextState,
        });
        if (result.error) {
          setIsActive(!nextState);
          setFeedback({ variant: 'error', message: result.error });
          return;
        }
      } finally {
        setIsSaving(false);
      }
    }

    setFeedback(
      nextState
        ? {
            variant: 'success',
            message: 'AI Chatbot is now active.',
          }
        : {
            variant: 'warning',
            message:
              'AI Chatbot is paused. Visitors will see your offline fallback message.',
          }
    );
  };

  return (
    <PageContainer
      title="AI Chatbot"
      description="Configure your customer-facing assistant and preview how visitors experience it on your website."
      action={
        canManageChatbot ? (
          <Button
            variant="primary"
            size="md"
            disabled={isSaving}
            leadingIcon={<Check className="w-4 h-4" aria-hidden="true" />}
            onClick={handleSave}
          >
            {isSaving ? 'Saving...' : 'Save Configuration'}
          </Button>
        ) : undefined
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
        ) : isLiveWorkspace && !canManageChatbot ? (
          <AlertBanner
            variant="info"
            title="Read-only access"
            message={`Your ${workspaceRole ?? 'current'} role can view AI Chatbot configuration. Only workspace Admins can save changes.`}
          />
        ) : null}

        {!isActive && !feedback ? (
          <AlertBanner
            variant="warning"
            title="Assistant is currently paused"
            message="Automated greetings are disabled. Resume the assistant when you are ready for visitors to chat."
          />
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Configuration panel */}
          <Card className="lg:col-span-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Assistant behavior
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Control how your assistant introduces itself and responds.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <StatusIndicator
                  variant={isActive ? 'active' : 'warning'}
                  label={isActive ? 'Active' : 'Paused'}
                />
                {canManageChatbot ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isSaving}
                    leadingIcon={
                      isActive ? (
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      )
                    }
                    onClick={handleToggleStatus}
                  >
                    {isActive ? 'Pause' : 'Resume'}
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="space-y-5">
              <FormField
                id="assistant-name"
                label="Assistant display name"
                required
                error={!assistantName.trim() ? 'Please enter a display name.' : undefined}
              >
                <TextInput
                  id="assistant-name"
                  value={assistantName}
                  disabled={!canManageChatbot}
                  onChange={(e) => setAssistantName(e.target.value)}
                  placeholder="e.g., VIRELEO Support Assistant"
                />
              </FormField>

              <FormField
                id="assistant-tone"
                label="Response tone"
                hint="Guides phrasing style across automated replies."
              >
                <SelectInput
                  id="assistant-tone"
                  value={tone}
                  disabled={!canManageChatbot}
                  onChange={(e) =>
                    setTone(e.target.value as ChatbotConfigRecord['tone'])
                  }
                >
                  <option value="professional">Professional &amp; concise</option>
                  <option value="warm">Warm &amp; conversational</option>
                  <option value="direct">Direct &amp; technical</option>
                </SelectInput>
              </FormField>

              <FormField
                id="assistant-greeting"
                label="Welcome greeting"
                required
                hint="Shown automatically when a visitor opens the chat widget."
                error={!greeting.trim() ? 'Please enter a welcome greeting.' : undefined}
              >
                <Textarea
                  id="assistant-greeting"
                  rows={3}
                  value={greeting}
                  disabled={!canManageChatbot}
                  onChange={(e) => setGreeting(e.target.value)}
                />
              </FormField>

              <FormField
                id="assistant-fallback"
                label="Offline or handoff message"
                hint="Displayed when the assistant is paused or needs a team member."
              >
                <Textarea
                  id="assistant-fallback"
                  rows={2}
                  value={fallbackMessage}
                  disabled={!canManageChatbot}
                  onChange={(e) => setFallbackMessage(e.target.value)}
                />
              </FormField>
            </div>
          </Card>

          {/* Live widget preview */}
          <Card padding="none" className="lg:col-span-5 overflow-hidden">
            <CardHeader className="px-5 py-4 border-b border-slate-200/80 bg-slate-50/70">
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Visitor preview</CardTitle>
                <span className="text-xs text-slate-500">
                  {isLiveWorkspace ? 'Live Knowledge Base AI' : 'Illustrative UI'}
                </span>
              </div>
              <CardDescription>
                {isLiveWorkspace
                  ? 'Test how your assistant answers using published Knowledge Base articles.'
                  : 'Preview how customers see your widget before publishing.'}
              </CardDescription>
            </CardHeader>

            <div className="p-5 bg-slate-50/50">
              <div className="bg-white border border-slate-200 rounded-xl shadow-[0_4px_16px_rgba(15,23,42,0.06)] overflow-hidden">
                {/* Widget header */}
                <div className="bg-[#0B162C] text-white px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-300 inline-flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {assistantName.trim() || 'Support Assistant'}
                      </p>
                      <p className="text-xs text-slate-300">
                        {isActive ? 'Online · Typical reply instant' : 'Offline · Leave a message'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Widget conversation preview */}
                <div className="p-4 space-y-3 min-h-[240px] flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="bg-slate-100 text-slate-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed max-w-[90%]">
                      {isActive
                        ? greeting.trim() || 'Welcome! How can we help today?'
                        : fallbackMessage.trim() || 'Our team is currently away.'}
                    </div>

                    {isActive && !isLiveWorkspace ? (
                      <>
                        <div className="flex justify-end">
                          <div className="bg-[#0B162C] text-white rounded-xl rounded-tr-sm px-3.5 py-2 text-sm max-w-[85%]">
                            {selectedPrompt}
                          </div>
                        </div>

                        <div className="bg-slate-100 text-slate-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed max-w-[90%]">
                          {SAMPLE_REPLIES[selectedPrompt]}
                        </div>
                      </>
                    ) : null}

                    {isActive && isLiveWorkspace ? (
                      liveQuestion ? (
                        <>
                          <div className="flex justify-end">
                            <div className="bg-[#0B162C] text-white rounded-xl rounded-tr-sm px-3.5 py-2 text-sm max-w-[85%]">
                              {liveQuestion}
                            </div>
                          </div>

                          {liveReplyLoading ? (
                            <div className="bg-slate-100 text-slate-500 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed max-w-[90%]">
                              Searching Knowledge Base &amp; generating reply...
                            </div>
                          ) : liveReplyError ? (
                            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-xs leading-relaxed max-w-[95%]">
                              {liveReplyError}
                            </div>
                          ) : liveReply ? (
                            <div className="space-y-1.5 max-w-[90%]">
                              <div className="bg-slate-100 text-slate-800 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
                                {liveReply}
                              </div>
                              {liveUsedArticles.length > 0 ? (
                                <p className="text-[11px] text-slate-500 px-1">
                                  Sources:{' '}
                                  {liveUsedArticles.map((a) => a.title).join(', ')}
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </>
                      ) : (
                        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2.5">
                          Select a sample prompt or enter a question below to test a live Knowledge Base-grounded reply.
                        </p>
                      )
                    ) : null}
                  </div>

                  {isActive ? (
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <p className="text-xs font-medium text-slate-500">
                        Try sample prompt:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SAMPLE_PROMPTS.map((prompt) => {
                          const isSelected = isLiveWorkspace
                            ? liveQuestion === prompt
                            : selectedPrompt === prompt;
                          return (
                            <button
                              key={prompt}
                              type="button"
                              disabled={isLiveWorkspace && liveReplyLoading}
                              onClick={() => void runPreviewPrompt(prompt)}
                              className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer text-left disabled:opacity-60 disabled:cursor-not-allowed ${
                                isSelected
                                  ? 'bg-teal-50 border-teal-600/40 text-teal-800 font-medium'
                                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {prompt}
                            </button>
                          );
                        })}
                      </div>

                      {isLiveWorkspace ? (
                        <form
                          onSubmit={handleCustomPromptSubmit}
                          className="flex items-center gap-2 pt-1"
                        >
                          <TextInput
                            value={customPrompt}
                            disabled={liveReplyLoading}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            placeholder="Ask a visitor question..."
                            aria-label="Test visitor question"
                            className="text-xs py-1.5"
                          />
                          <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            disabled={liveReplyLoading || !customPrompt.trim()}
                            aria-label="Send test question"
                            leadingIcon={<Send className="w-3.5 h-3.5" aria-hidden="true" />}
                          >
                            Test
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Visitor message capture remains available while paused.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
