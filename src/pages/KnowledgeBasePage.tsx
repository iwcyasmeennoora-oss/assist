import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Plus, Search } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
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
  type ArticleCategory,
  type KnowledgeArticle,
  createKnowledgeArticle,
  deleteKnowledgeArticle,
  listKnowledgeArticles,
  toggleArticlePublished,
  updateKnowledgeArticle,
} from '../services/workspaceService';

const INITIAL_ARTICLES: KnowledgeArticle[] = [
  {
    id: 'kb-1',
    title: 'Getting Started & Widget Installation',
    category: 'Guides',
    excerpt:
      'Step-by-step instructions to add the VIRELEO Assist snippet to your marketing site or web app.',
    published: true,
    updatedAt: 'Today',
  },
  {
    id: 'kb-2',
    title: 'Subscription Billing & Refund Policy',
    category: 'Policies',
    excerpt:
      'Details on monthly vs. annual billing cycles, invoice downloads, and the 14-day review policy.',
    published: true,
    updatedAt: 'Yesterday',
  },
  {
    id: 'kb-3',
    title: 'How Lead Qualification Works',
    category: 'FAQs',
    excerpt:
      'Explains when the chatbot prompts visitors for contact information and routes inquiries.',
    published: true,
    updatedAt: 'Dec 4, 2026',
  },
  {
    id: 'kb-4',
    title: 'Data Privacy & Retention Standards',
    category: 'Policies',
    excerpt:
      'Draft overview covering customer chat retention windows and workspace access controls.',
    published: false,
    updatedAt: 'Dec 1, 2026',
  },
];

export function KnowledgeBasePage() {
  const { workspace, workspaceRole, isDemoMode, isLiveWorkspace } = useAuth();
  const canManageKnowledge =
    isDemoMode || (isLiveWorkspace && workspaceRole === 'Admin');

  const [articles, setArticles] = useState<KnowledgeArticle[]>(INITIAL_ARTICLES);
  const [categoryFilter, setCategoryFilter] = useState<'All' | ArticleCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [pendingDeleteArticleId, setPendingDeleteArticleId] = useState<
    string | null
  >(null);
  const [deletingArticleId, setDeletingArticleId] = useState<string | null>(
    null
  );

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('FAQs');
  const [excerpt, setExcerpt] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const resetEditorState = () => {
    setEditingArticleId(null);
    setTitle('');
    setCategory('FAQs');
    setExcerpt('');
    setShowAddForm(false);
  };

  useEffect(() => {
    if (!canManageKnowledge) {
      setShowAddForm(false);
      setEditingArticleId(null);
      setPendingDeleteArticleId(null);
    }
    if (!isLiveWorkspace || !workspace?.id) {
      setArticles(INITIAL_ARTICLES);
      setEditingArticleId(null);
      setPendingDeleteArticleId(null);
      setFeedback(null);
      return;
    }

    let cancelled = false;
    listKnowledgeArticles(workspace.id, {
      publishedOnly: !canManageKnowledge,
    }).then((res) => {
      if (cancelled) return;
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
      setArticles(res.articles);
    });

    return () => {
      cancelled = true;
    };
  }, [canManageKnowledge, isLiveWorkspace, workspace?.id]);

  const reloadLiveArticles = async (workspaceId: string) => {
    const res = await listKnowledgeArticles(workspaceId, {
      publishedOnly: !canManageKnowledge,
    });
    if (!res.error) {
      setArticles(res.articles);
    }
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCat =
        categoryFilter === 'All' || article.category === categoryFilter;
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [articles, categoryFilter, searchQuery]);

  const handleOpenCreateEditor = () => {
    if (showAddForm) {
      resetEditorState();
      return;
    }
    setEditingArticleId(null);
    setTitle('');
    setCategory('FAQs');
    setExcerpt('');
    setShowAddForm(true);
  };

  const handleStartEdit = (article: KnowledgeArticle) => {
    if (!canManageKnowledge) return;
    setPendingDeleteArticleId(null);
    setEditingArticleId(article.id);
    setTitle(article.title);
    setCategory(article.category);
    setExcerpt(article.excerpt);
    setShowAddForm(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageKnowledge) return;
    if (!title.trim() || !excerpt.trim()) {
      setFeedback({
        variant: 'error',
        message: 'Article title and answer summary are required.',
      });
      return;
    }

    if (editingArticleId) {
      const existing = articles.find((item) => item.id === editingArticleId);
      if (!existing) {
        resetEditorState();
        return;
      }

      if (isLiveWorkspace && workspace?.id) {
        setIsSaving(true);
        try {
          const res = await updateKnowledgeArticle(
            workspace.id,
            editingArticleId,
            {
              title,
              category,
              excerpt,
            }
          );
          if (res.error) {
            setFeedback({ variant: 'error', message: res.error });
            return;
          }
          await reloadLiveArticles(workspace.id);
        } finally {
          setIsSaving(false);
        }
      } else {
        setArticles((prev) =>
          prev.map((item) =>
            item.id === editingArticleId
              ? {
                  ...item,
                  title: title.trim(),
                  category,
                  excerpt: excerpt.trim(),
                  updatedAt: 'Just now',
                }
              : item
          )
        );
      }

      const savedTitle = title.trim();
      resetEditorState();
      setFeedback({
        variant: 'success',
        message: isLiveWorkspace
          ? `"${savedTitle}" updated in your Knowledge Base.`
          : `"${savedTitle}" updated in Knowledge Base preview.`,
      });
      return;
    }

    let created: KnowledgeArticle = {
      id: `kb-${Date.now()}`,
      title: title.trim(),
      category,
      excerpt: excerpt.trim(),
      published: true,
      updatedAt: 'Just now',
    };

    if (isLiveWorkspace && workspace?.id) {
      setIsSaving(true);
      try {
        const res = await createKnowledgeArticle(workspace.id, {
          title,
          category,
          excerpt,
        });
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
        if (res.article) {
          created = res.article;
        }
        await reloadLiveArticles(workspace.id);
      } finally {
        setIsSaving(false);
      }
    } else {
      setArticles((prev) => [created, ...prev]);
    }

    resetEditorState();
    setFeedback({
      variant: 'success',
      message: isLiveWorkspace
        ? `"${created.title}" published to your Knowledge Base.`
        : `"${created.title}" published to Knowledge Base preview.`,
    });
  };

  const handleTogglePublished = async (article: KnowledgeArticle) => {
    if (!canManageKnowledge) return;
    const nextState = !article.published;

    if (isLiveWorkspace && workspace?.id) {
      const res = await toggleArticlePublished(
        workspace.id,
        article.id,
        nextState
      );
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
      await reloadLiveArticles(workspace.id);
    } else {
      setArticles((prev) =>
        prev.map((item) =>
          item.id === article.id
            ? { ...item, published: nextState, updatedAt: 'Just now' }
            : item
        )
      );
    }

    setFeedback({
      variant: nextState ? 'success' : 'warning',
      message: nextState
        ? `"${article.title}" is now published for assistant answers.`
        : `"${article.title}" moved to draft and excluded from assistant replies.`,
    });
  };

  const handleConfirmDeleteArticle = async (article: KnowledgeArticle) => {
    if (!canManageKnowledge) return;
    setDeletingArticleId(article.id);
    try {
      if (isLiveWorkspace && workspace?.id) {
        const res = await deleteKnowledgeArticle(workspace.id, article.id);
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
        await reloadLiveArticles(workspace.id);
      } else {
        setArticles((prev) => prev.filter((item) => item.id !== article.id));
      }

      if (editingArticleId === article.id) {
        resetEditorState();
      }
      setPendingDeleteArticleId(null);
      setFeedback({
        variant: 'warning',
        message: isLiveWorkspace
          ? `"${article.title}" was deleted from your Knowledge Base.`
          : `"${article.title}" was removed from Knowledge Base preview.`,
      });
    } finally {
      setDeletingArticleId(null);
    }
  };

  const handleResetFilters = () => {
    setCategoryFilter('All');
    setSearchQuery('');
  };

  return (
    <PageContainer
      title="Knowledge Base"
      description="Add FAQs, company policies, and help guides so your AI Chatbot gives accurate answers."
      action={
        canManageKnowledge ? (
          <Button
            variant="primary"
            size="md"
            leadingIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            onClick={handleOpenCreateEditor}
          >
            {showAddForm ? 'Close Editor' : 'Add Article'}
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <WorkspaceStatusBanner />

        {feedback ? (
          <AlertBanner
            variant={feedback.variant}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : isLiveWorkspace && !canManageKnowledge ? (
          <AlertBanner
            variant="info"
            title="Read-only knowledge library"
            message={`Showing published articles for your ${workspaceRole ?? 'current'} role. Only workspace Admins can add or update articles.`}
          />
        ) : null}

        {canManageKnowledge && showAddForm ? (
          <Card>
            <form onSubmit={handleSaveArticle} className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingArticleId
                  ? 'Edit knowledge article'
                  : 'New knowledge article'}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  id="kb-title"
                  label="Article title"
                  required
                  className="sm:col-span-2"
                >
                  <TextInput
                    id="kb-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Enterprise SLA & Uptime Policy"
                  />
                </FormField>

                <FormField id="kb-category" label="Category">
                  <SelectInput
                    id="kb-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as ArticleCategory)
                    }
                  >
                    <option value="FAQs">FAQs</option>
                    <option value="Policies">Policies</option>
                    <option value="Guides">Guides</option>
                  </SelectInput>
                </FormField>
              </div>

              <FormField id="kb-excerpt" label="Content summary" required>
                <Textarea
                  id="kb-excerpt"
                  rows={3}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Write the clear policy or answer the chatbot should reference..."
                />
              </FormField>

              <div className="flex items-center justify-end gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={resetEditorState}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                  {isSaving
                    ? editingArticleId
                      ? 'Saving...'
                      : 'Publishing...'
                    : editingArticleId
                      ? 'Save Changes'
                      : 'Publish Article'}
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        {/* Filter & Search bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {(['All', 'FAQs', 'Policies', 'Guides'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <TextInput
              aria-label="Search knowledge articles"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles..."
              className="pl-9 min-h-[38px]"
            />
          </div>
        </div>

        {filteredArticles.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" aria-hidden="true" />}
            title={articles.length === 0 ? 'No knowledge articles yet' : 'No articles found'}
            description={
              articles.length === 0
                ? 'Publish your first FAQ, policy, or guide so your AI Chatbot can answer visitor questions accurately.'
                : 'No help articles match your current filter. Reset filters or add a new FAQ or policy article.'
            }
            actions={
              articles.length > 0 ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
              ) : canManageKnowledge ? (
                <Button variant="primary" onClick={() => setShowAddForm(true)}>
                  Add First Article
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Card padding="none">
            <ul className="divide-y divide-slate-100">
              {filteredArticles.map((article) => (
                <li
                  key={article.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {article.title}
                      </h3>
                      <StatusIndicator
                        variant={article.published ? 'active' : 'inactive'}
                        label={article.published ? 'Published' : 'Draft'}
                        className="text-xs"
                      />
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                      {article.excerpt}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Updated {article.updatedAt}
                      </span>
                    </div>
                  </div>

                  {canManageKnowledge ? (
                    <div className="shrink-0 flex flex-wrap items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStartEdit(article)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleTogglePublished(article)}
                      >
                        {article.published ? 'Move to Draft' : 'Publish'}
                      </Button>
                      {pendingDeleteArticleId === article.id ? (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={deletingArticleId === article.id}
                            onClick={() => handleConfirmDeleteArticle(article)}
                          >
                            {deletingArticleId === article.id
                              ? 'Deleting...'
                              : 'Confirm'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deletingArticleId === article.id}
                            onClick={() => setPendingDeleteArticleId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPendingDeleteArticleId(article.id)}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
