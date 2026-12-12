import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Users } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, SelectInput, TextInput } from '../components/ui/FormField';
import { StatusIndicator, type StatusVariant } from '../components/ui/StatusIndicator';
import { WorkspaceStatusBanner } from '../components/ui/WorkspaceStatusBanner';
import { useAuth } from '../context/AuthContext';
import {
  type LeadItem,
  type LeadStage,
  createLead,
  deleteLead,
  listLeads,
  updateLead,
  updateLeadStage,
} from '../services/workspaceService';

const INITIAL_LEADS: LeadItem[] = [
  {
    id: 'lead-1',
    name: 'Marcus Chen',
    email: 'marcus@northwindlabs.com',
    company: 'Northwind Labs',
    source: 'Pricing Chat',
    stage: 'new',
    capturedAt: 'Today, 10:16 AM',
  },
  {
    id: 'lead-2',
    name: 'Hannah Brooks',
    email: 'hannah@vervecommerce.io',
    company: 'Verve Commerce',
    source: 'Demo Request',
    stage: 'qualified',
    capturedAt: 'Yesterday',
  },
  {
    id: 'lead-3',
    name: 'Liam O’Connor',
    email: 'liam@harborhealth.org',
    company: 'Harbor Health',
    source: 'Help Center Widget',
    stage: 'contacted',
    capturedAt: 'Dec 4, 2026',
  },
  {
    id: 'lead-4',
    name: 'Priya Nair',
    email: 'priya@kinetixops.com',
    company: 'Kinetix Ops',
    source: 'Pricing Chat',
    stage: 'qualified',
    capturedAt: 'Dec 2, 2026',
  },
];

const STAGE_META: Record<
  LeadStage,
  { label: string; variant: StatusVariant }
> = {
  new: { label: 'New', variant: 'pending' },
  qualified: { label: 'Qualified', variant: 'active' },
  contacted: { label: 'Contacted', variant: 'inactive' },
};

export function LeadsPage() {
  const { workspace, workspaceRole, isDemoMode, isLiveWorkspace } = useAuth();
  const canManageLeads =
    isDemoMode ||
    (isLiveWorkspace &&
      (workspaceRole === 'Admin' || workspaceRole === 'Support Agent'));
  const canDeleteLeads =
    isDemoMode || (isLiveWorkspace && workspaceRole === 'Admin');

  const [leads, setLeads] = useState<LeadItem[]>(INITIAL_LEADS);
  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [pendingDeleteLeadId, setPendingDeleteLeadId] = useState<string | null>(
    null
  );
  const [deletingLeadId, setDeletingLeadId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [source, setSource] = useState('Website Chat');
  const [stage, setStage] = useState<LeadStage>('new');
  const [isSaving, setIsSaving] = useState(false);

  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const resetFormState = () => {
    setEditingLeadId(null);
    setName('');
    setEmail('');
    setCompany('');
    setSource('Website Chat');
    setStage('new');
    setShowAddForm(false);
  };

  useEffect(() => {
    if (!canManageLeads) {
      setShowAddForm(false);
      setEditingLeadId(null);
    }
    if (!canDeleteLeads) {
      setPendingDeleteLeadId(null);
    }
    if (!isLiveWorkspace || !workspace?.id) {
      setLeads(INITIAL_LEADS);
      setEditingLeadId(null);
      setPendingDeleteLeadId(null);
      setFeedback(null);
      return;
    }

    let cancelled = false;
    listLeads(workspace.id).then((res) => {
      if (cancelled) return;
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
      setLeads(res.leads);
    });

    return () => {
      cancelled = true;
    };
  }, [canDeleteLeads, canManageLeads, isLiveWorkspace, workspace?.id]);

  const reloadLiveLeads = async (workspaceId: string) => {
    const res = await listLeads(workspaceId);
    if (!res.error) {
      setLeads(res.leads);
    }
  };

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesStage = stageFilter === 'all' || lead.stage === stageFilter;
      const matchesSearch =
        !q ||
        lead.name.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.company.toLowerCase().includes(q);
      return matchesStage && matchesSearch;
    });
  }, [leads, stageFilter, searchQuery]);

  const handleOpenCreateForm = () => {
    if (showAddForm) {
      resetFormState();
      return;
    }
    setEditingLeadId(null);
    setName('');
    setEmail('');
    setCompany('');
    setSource('Website Chat');
    setStage('new');
    setShowAddForm(true);
  };

  const handleStartEdit = (lead: LeadItem) => {
    if (!canManageLeads) return;
    setPendingDeleteLeadId(null);
    setEditingLeadId(lead.id);
    setName(lead.name);
    setEmail(lead.email);
    setCompany(lead.company);
    setSource(lead.source);
    setStage(lead.stage);
    setShowAddForm(true);
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageLeads) return;
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setFeedback({
        variant: 'error',
        message: 'Please provide a valid contact name and email address.',
      });
      return;
    }

    if (editingLeadId) {
      const existing = leads.find((item) => item.id === editingLeadId);
      if (!existing) {
        resetFormState();
        return;
      }

      if (isLiveWorkspace && workspace?.id) {
        setIsSaving(true);
        try {
          const res = await updateLead(workspace.id, editingLeadId, {
            name,
            email,
            company,
            source,
            stage,
          });
          if (res.error) {
            setFeedback({ variant: 'error', message: res.error });
            return;
          }
          await reloadLiveLeads(workspace.id);
        } finally {
          setIsSaving(false);
        }
      } else {
        setLeads((prev) =>
          prev.map((item) =>
            item.id === editingLeadId
              ? {
                  ...item,
                  name: name.trim(),
                  email: email.trim(),
                  company: company.trim() || 'Independent',
                  source,
                  stage,
                }
              : item
          )
        );
      }

      const updatedName = name.trim();
      resetFormState();
      setFeedback({
        variant: 'success',
        message: isLiveWorkspace
          ? `Updated ${updatedName} in your workspace leads.`
          : `Updated ${updatedName} in your leads list (demo preview).`,
      });
      return;
    }

    let created: LeadItem = {
      id: `lead-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      company: company.trim() || 'Independent',
      source,
      stage: 'new',
      capturedAt: 'Just now',
    };

    if (isLiveWorkspace && workspace?.id) {
      setIsSaving(true);
      try {
        const res = await createLead(workspace.id, {
          name,
          email,
          company,
          source,
        });
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
        if (res.lead) {
          created = res.lead;
        }
        await reloadLiveLeads(workspace.id);
      } finally {
        setIsSaving(false);
      }
    } else {
      setLeads((prev) => [created, ...prev]);
    }

    resetFormState();
    setFeedback({
      variant: 'success',
      message: isLiveWorkspace
        ? `${created.name} saved to your workspace leads.`
        : `${created.name} added to your leads list (demo preview).`,
    });
  };

  const handleAdvanceStage = async (lead: LeadItem) => {
    if (!canManageLeads) return;
    const nextStage: LeadStage =
      lead.stage === 'new'
        ? 'qualified'
        : lead.stage === 'qualified'
          ? 'contacted'
          : 'new';

    if (isLiveWorkspace && workspace?.id) {
      const res = await updateLeadStage(workspace.id, lead.id, nextStage);
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
      await reloadLiveLeads(workspace.id);
    } else {
      setLeads((prev) =>
        prev.map((item) =>
          item.id === lead.id ? { ...item, stage: nextStage } : item
        )
      );
    }

    setFeedback({
      variant: 'success',
      message: `Updated ${lead.name} to ${STAGE_META[nextStage].label}.`,
    });
  };

  const handleConfirmDeleteLead = async (lead: LeadItem) => {
    if (!canDeleteLeads) return;
    setDeletingLeadId(lead.id);
    try {
      if (isLiveWorkspace && workspace?.id) {
        const res = await deleteLead(workspace.id, lead.id);
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
        await reloadLiveLeads(workspace.id);
      } else {
        setLeads((prev) => prev.filter((item) => item.id !== lead.id));
      }

      if (editingLeadId === lead.id) {
        resetFormState();
      }
      setPendingDeleteLeadId(null);
      setFeedback({
        variant: 'warning',
        message: isLiveWorkspace
          ? `${lead.name} was deleted from your workspace leads.`
          : `${lead.name} was removed from your leads list (demo preview).`,
      });
    } finally {
      setDeletingLeadId(null);
    }
  };

  const handleResetFilters = () => {
    setStageFilter('all');
    setSearchQuery('');
  };

  return (
    <PageContainer
      title="Leads"
      description="Capture visitor contact details from chat conversations and track qualification status."
      action={
        canManageLeads ? (
          <Button
            variant="primary"
            size="md"
            leadingIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            onClick={handleOpenCreateForm}
          >
            {showAddForm ? 'Close Form' : 'Add Lead'}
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
        ) : isLiveWorkspace && !canManageLeads ? (
          <AlertBanner
            variant="info"
            title="Read-only access"
            message={`Your ${workspaceRole ?? 'Viewer'} role can review captured leads without creating or modifying records.`}
          />
        ) : null}

        {canManageLeads && showAddForm ? (
          <Card>
            <form onSubmit={handleSaveLead} className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-base font-semibold text-slate-900">
                  {editingLeadId
                    ? 'Edit prospective customer'
                    : 'Add prospective customer'}
                </h2>
                <span className="text-xs text-slate-500">
                  {isLiveWorkspace ? 'Saved to workspace' : 'Illustrative local entry'}
                </span>
              </div>

              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  editingLeadId ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
                } gap-4`}
              >
                <FormField id="lead-name" label="Full name" required>
                  <TextInput
                    id="lead-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Taylor"
                  />
                </FormField>

                <FormField id="lead-email" label="Work email" required>
                  <TextInput
                    id="lead-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@company.com"
                  />
                </FormField>

                <FormField id="lead-company" label="Company">
                  <TextInput
                    id="lead-company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Corp"
                  />
                </FormField>

                <FormField id="lead-source" label="Capture source">
                  <SelectInput
                    id="lead-source"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                  >
                    <option value="Website Chat">Website Chat</option>
                    <option value="Pricing Chat">Pricing Chat</option>
                    <option value="Demo Request">Demo Request</option>
                    <option value="Help Center Widget">Help Center Widget</option>
                  </SelectInput>
                </FormField>

                {editingLeadId ? (
                  <FormField id="lead-stage" label="Stage">
                    <SelectInput
                      id="lead-stage"
                      value={stage}
                      onChange={(e) => setStage(e.target.value as LeadStage)}
                    >
                      <option value="new">New</option>
                      <option value="qualified">Qualified</option>
                      <option value="contacted">Contacted</option>
                    </SelectInput>
                  </FormField>
                ) : null}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={resetFormState}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                  {isSaving
                    ? 'Saving...'
                    : editingLeadId
                      ? 'Save Changes'
                      : 'Save Lead'}
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        {/* Filter & Search bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'new', label: 'New' },
                { key: 'qualified', label: 'Qualified' },
                { key: 'contacted', label: 'Contacted' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStageFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  stageFilter === tab.key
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
              aria-label="Search leads"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, or company..."
              className="pl-9 min-h-[38px]"
            />
          </div>
        </div>

        {filteredLeads.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" aria-hidden="true" />}
            title={leads.length === 0 ? 'No leads captured yet' : 'No leads match your view'}
            description={
              leads.length === 0
                ? 'Add a prospective contact above or capture visitor emails automatically from your AI Chatbot.'
                : 'Adjust your search query or stage filter, or add a new lead to track follow-up.'
            }
            actions={
              leads.length > 0 ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Clear Filters
                </Button>
              ) : canManageLeads ? (
                <Button variant="primary" onClick={() => setShowAddForm(true)}>
                  Add First Lead
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/90 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4 sm:px-5">Contact</th>
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Captured</th>
                    <th className="py-3 px-4 sm:px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredLeads.map((lead) => {
                    const meta = STAGE_META[lead.stage];
                    return (
                      <tr
                        key={lead.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 sm:px-5">
                          <p className="font-semibold text-slate-900">
                            {lead.name}
                          </p>
                          <p className="text-xs text-slate-500">{lead.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {lead.company}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {lead.source}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusIndicator
                            variant={meta.variant}
                            label={meta.label}
                          />
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {lead.capturedAt}
                        </td>
                        <td className="py-3.5 px-4 sm:px-5 text-right">
                          {canManageLeads ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleAdvanceStage(lead)}
                              >
                                Update Stage
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStartEdit(lead)}
                              >
                                Edit
                              </Button>
                              {canDeleteLeads ? (
                                pendingDeleteLeadId === lead.id ? (
                                  <>
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      disabled={deletingLeadId === lead.id}
                                      onClick={() =>
                                        handleConfirmDeleteLead(lead)
                                      }
                                    >
                                      {deletingLeadId === lead.id
                                        ? 'Deleting...'
                                        : 'Confirm'}
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      disabled={deletingLeadId === lead.id}
                                      onClick={() => setPendingDeleteLeadId(null)}
                                    >
                                      Cancel
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      setPendingDeleteLeadId(lead.id)
                                    }
                                  >
                                    Delete
                                  </Button>
                                )
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              View only
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
