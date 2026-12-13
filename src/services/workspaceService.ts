import type { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { StatusVariant } from '../components/ui/StatusIndicator';
import type { AppRoutePath } from '../types/navigation';

export interface WorkspaceOnboardingData {
  workspaceName: string;
  industry: string;
  teamSize: string;
  assistantName: string;
  primaryGoal: 'support' | 'leads' | 'both';
  welcomeGreeting: string;
  preloadFaqs: boolean;
  completed: boolean;
}

export interface WorkspaceRecord {
  id: string;
  ownerId: string;
  name: string;
  industry: string;
  teamSize: string;
  supportEmail: string;
  defaultLanguage: string;
  businessHours: string;
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface ChatbotConfigRecord {
  assistantName: string;
  greeting: string;
  tone: 'professional' | 'warm' | 'direct';
  fallbackMessage: string;
  primaryGoal: 'support' | 'leads' | 'both';
  isActive: boolean;
}

export type ThreadStatus = 'needs_reply' | 'resolved';

export interface ChatMessage {
  id: string;
  sender: 'visitor' | 'assistant' | 'agent';
  author: string;
  text: string;
  time: string;
  createdAtIso?: string;
}

export interface ConversationThread {
  id: string;
  visitorName: string;
  visitorEmail: string;
  channel: string;
  status: ThreadStatus;
  updatedAt: string;
  updatedAtIso?: string;
  messages: ChatMessage[];
}

export type LeadStage = 'new' | 'qualified' | 'contacted';

export interface LeadItem {
  id: string;
  name: string;
  email: string;
  company: string;
  source: string;
  stage: LeadStage;
  capturedAt: string;
}

export type ArticleCategory = 'FAQs' | 'Policies' | 'Guides';

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: ArticleCategory;
  excerpt: string;
  published: boolean;
  updatedAt: string;
}

export interface ProfileRecord {
  id: string;
  fullName: string;
  email: string;
  companyName: string;
  updatedAt: string;
}

export type TeamRole = 'Admin' | 'Support Agent' | 'Viewer';

export interface TeamMember {
  id: string;
  userId?: string | null;
  name: string;
  email: string;
  role: TeamRole;
  status: 'active' | 'pending';
}

export type IntegrationState = 'connected' | 'available' | 'attention';

export interface IntegrationRecord {
  id: string;
  providerKey: string;
  name: string;
  category: string;
  description: string;
  state: IntegrationState;
}

export interface DashboardSnapshot {
  chatbotStatus: {
    variant: StatusVariant;
    statusLabel: string;
    summary: string;
    channelLabel: string;
    coverageLabel: string;
  };
  metrics: {
    id: string;
    label: string;
    value: string;
    context: string;
  }[];
  recentActivity: {
    id: string;
    title: string;
    category: string;
    timestamp: string;
    path: AppRoutePath;
  }[];
}

export interface AnalyticsSnapshot {
  dateRangeLabel?: string;
  metrics: { label: string; value: string; note: string }[];
  topics: { topic: string; share: number; count: string }[];
}

export type AnalyticsQueryRange =
  | '7d'
  | '30d'
  | { timeframe: 'custom'; startDate: string; endDate: string };

export const DEFAULT_INTEGRATION_CATALOG: Omit<IntegrationRecord, 'id'>[] = [
  {
    providerKey: 'widget',
    name: 'Website Chat Widget',
    category: 'Website Channel',
    description:
      'Embed the VIRELEO Assist assistant on any marketing page or web application.',
    state: 'connected',
  },
  {
    providerKey: 'slack',
    name: 'Slack Notifications',
    category: 'Team Alerts',
    description:
      'Receive instant channel alerts when a visitor requests a human handoff or leaves a lead.',
    state: 'available',
  },
  {
    providerKey: 'hubspot',
    name: 'HubSpot CRM',
    category: 'Lead Sync',
    description:
      'Automatically sync captured leads and conversation summaries into HubSpot contacts.',
    state: 'available',
  },
  {
    providerKey: 'shopify',
    name: 'Shopify Storefront',
    category: 'E-Commerce',
    description:
      'Answer order tracking and return policy questions directly inside your storefront.',
    state: 'available',
  },
  {
    providerKey: 'zendesk',
    name: 'Zendesk Support',
    category: 'Helpdesk',
    description:
      'Escalate unresolved support conversations into structured Zendesk tickets.',
    state: 'available',
  },
  {
    providerKey: 'calendar',
    name: 'Google Calendar',
    category: 'Scheduling',
    description:
      'Allow qualified leads to pick an available discovery call slot during chat.',
    state: 'available',
  },
];

export function isSchemaMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string; details?: string };
  if (err.code === 'PGRST205' || err.code === '42P01') return true;
  const msg = `${err.message ?? ''} ${err.details ?? ''}`.toLowerCase();
  return (
    msg.includes('schema cache') ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

export function formatRelativeTime(isoValue?: string | null): string {
  if (!isoValue) return 'Just now';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return 'Just now';

  const diffMs = Date.now() - parsed.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatMessageTime(isoValue?: string | null): string {
  if (!isoValue) return 'Just now';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return 'Just now';
  const diffDays = Math.floor((Date.now() - parsed.getTime()) / 86400000);
  if (diffDays === 0) {
    return parsed.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  if (diffDays === 1) return 'Yesterday';
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function mapWorkspaceRow(row: Record<string, unknown>): WorkspaceRecord {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    name: String(row.name ?? 'VIRELEO Assist'),
    industry: String(row.industry ?? 'SaaS & Software'),
    teamSize: String(row.team_size ?? '6-20'),
    supportEmail: String(row.support_email ?? 'support@vireleo.com'),
    defaultLanguage: String(row.default_language ?? 'en'),
    businessHours: String(row.business_hours ?? '24_7'),
    onboardingCompleted: Boolean(row.onboarding_completed),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export function parseTeamRole(value: unknown): TeamRole | null {
  if (value === 'Admin' || value === 'Support Agent' || value === 'Viewer') {
    return value;
  }
  return null;
}

const ROLE_PRIORITY: Record<TeamRole, number> = {
  Admin: 1,
  'Support Agent': 2,
  Viewer: 3,
};

export async function fetchUserWorkspace(
  userId: string,
  options?: {
    email?: string | null;
    emailConfirmed?: boolean;
  }
): Promise<{
  workspace: WorkspaceRecord | null;
  role: TeamRole | null;
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { workspace: null, role: null, schemaMissing: false };
  }

  const normalizedEmail = (options?.email ?? '').trim().toLowerCase();

  const { data: owned, error: ownedError } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: true })
    .limit(1);

  if (ownedError) {
    if (isSchemaMissingError(ownedError)) {
      return { workspace: null, role: null, schemaMissing: true };
    }
    return {
      workspace: null,
      role: null,
      schemaMissing: false,
      error: ownedError.message,
    };
  }

  if (owned && owned.length > 0) {
    const ownedWorkspace = mapWorkspaceRow(owned[0] as Record<string, unknown>);
    const { data: ownerMemberRows, error: ownerMemberError } = await supabase
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', ownedWorkspace.id)
      .eq('user_id', userId)
      .eq('status', 'active')
      .limit(1);

    if (ownerMemberError && isSchemaMissingError(ownerMemberError)) {
      return { workspace: null, role: null, schemaMissing: true };
    }

    const memberRole = parseTeamRole(ownerMemberRows?.[0]?.role);
    // Database get_workspace_role() resolves workspaces.owner_id === auth.uid() as Admin
    return {
      workspace: ownedWorkspace,
      role: memberRole ?? 'Admin',
      schemaMissing: false,
    };
  }

  const { data: memberships, error: memberError } = await supabase
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: true });

  if (memberError) {
    if (isSchemaMissingError(memberError)) {
      return { workspace: null, role: null, schemaMissing: true };
    }
    return {
      workspace: null,
      role: null,
      schemaMissing: false,
      error: memberError.message,
    };
  }

  let sharedWorkspaceId: string | undefined;
  let resolvedRole: TeamRole | null = null;

  if (memberships && memberships.length > 0) {
    const firstWorkspaceId = String(memberships[0].workspace_id);
    const sameWorkspaceRows = memberships
      .filter((row) => String(row.workspace_id) === firstWorkspaceId)
      .map((row) => ({
        workspaceId: String(row.workspace_id),
        role: parseTeamRole(row.role),
      }))
      .filter(
        (row): row is { workspaceId: string; role: TeamRole } =>
          row.role !== null
      )
      .sort((a, b) => ROLE_PRIORITY[a.role] - ROLE_PRIORITY[b.role]);

    if (sameWorkspaceRows.length > 0) {
      sharedWorkspaceId = sameWorkspaceRows[0].workspaceId;
      resolvedRole = sameWorkspaceRows[0].role;
    }
  }

  // Fallback for invited active members whose user_id is still NULL,
  // strictly gated on a verified/confirmed email matching the membership row.
  if (!sharedWorkspaceId && options?.emailConfirmed === true && normalizedEmail) {
    const { data: unlinkedMemberships, error: emailMemberError } = await supabase
      .from('workspace_members')
      .select('id, workspace_id, email, role')
      .is('user_id', null)
      .eq('status', 'active')
      .order('created_at', { ascending: true });

    if (emailMemberError) {
      if (isSchemaMissingError(emailMemberError)) {
        return { workspace: null, role: null, schemaMissing: true };
      }
      return {
        workspace: null,
        role: null,
        schemaMissing: false,
        error: emailMemberError.message,
      };
    }

    const matchedRow = (unlinkedMemberships ?? []).find(
      (row) =>
        String(row.email ?? '').trim().toLowerCase() === normalizedEmail
    );

    const matchedRole = matchedRow ? parseTeamRole(matchedRow.role) : null;
    if (matchedRow?.workspace_id && matchedRole) {
      sharedWorkspaceId = String(matchedRow.workspace_id);
      resolvedRole = matchedRole;

      // Only Admins have RLS UPDATE permission on workspace_members;
      // check for any existing user_id row in that workspace first to prevent duplicates.
      if (matchedRole === 'Admin' && matchedRow.id) {
        const { data: existingLinked, error: linkedCheckError } = await supabase
          .from('workspace_members')
          .select('id')
          .eq('workspace_id', sharedWorkspaceId)
          .eq('user_id', userId)
          .limit(1);

        if (!linkedCheckError && existingLinked && existingLinked.length === 0) {
          await supabase
            .from('workspace_members')
            .update({ user_id: userId })
            .eq('id', String(matchedRow.id))
            .eq('workspace_id', sharedWorkspaceId)
            .is('user_id', null)
            .select('id')
            .maybeSingle();
        }
      }
    }
  }

  if (!sharedWorkspaceId || !resolvedRole) {
    return { workspace: null, role: null, schemaMissing: false };
  }

  const { data: sharedWorkspace, error: sharedError } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', sharedWorkspaceId)
    .maybeSingle();

  if (sharedError) {
    if (isSchemaMissingError(sharedError)) {
      return { workspace: null, role: null, schemaMissing: true };
    }
    return {
      workspace: null,
      role: null,
      schemaMissing: false,
      error: sharedError.message,
    };
  }

  if (!sharedWorkspace) {
    return { workspace: null, role: null, schemaMissing: false };
  }

  return {
    workspace: mapWorkspaceRow(sharedWorkspace as Record<string, unknown>),
    role: resolvedRole,
    schemaMissing: false,
  };
}

export async function completeWorkspaceOnboarding(params: {
  userId: string;
  userEmail: string;
  userFullName: string;
  existingWorkspaceId?: string | null;
  data: WorkspaceOnboardingData;
}): Promise<{
  workspace: WorkspaceRecord | null;
  role: TeamRole | null;
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { workspace: null, role: null, schemaMissing: false };
  }

  const { userId, userEmail, userFullName, existingWorkspaceId, data } = params;

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return {
      workspace: null,
      role: null,
      schemaMissing: false,
      error:
        'Your authentication session has expired or is missing. Please sign in again to launch your workspace.',
    };
  }

  if (authData.user.id !== userId) {
    return {
      workspace: null,
      role: null,
      schemaMissing: false,
      error:
        'Your active session does not match this account. Please sign in again to continue.',
    };
  }

  let workspace: WorkspaceRecord | null = null;

  if (existingWorkspaceId) {
    const { data: updated, error } = await supabase
      .from('workspaces')
      .update({
        name: data.workspaceName.trim(),
        industry: data.industry,
        team_size: data.teamSize,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingWorkspaceId)
      .select('*')
      .maybeSingle();

    if (error) {
      if (isSchemaMissingError(error)) {
        return { workspace: null, role: null, schemaMissing: true };
      }
      return {
        workspace: null,
        role: null,
        schemaMissing: false,
        error: error.message,
      };
    }
    if (!updated) {
      return {
        workspace: null,
        role: null,
        schemaMissing: false,
        error: 'You do not have permission to update this workspace.',
      };
    }
    workspace = mapWorkspaceRow(updated as Record<string, unknown>);
  } else {
    const { data: existingList, error: checkError } = await supabase
      .from('workspaces')
      .select('*')
      .eq('owner_id', userId)
      .limit(1);

    if (checkError) {
      if (isSchemaMissingError(checkError)) {
        return { workspace: null, role: null, schemaMissing: true };
      }
      return {
        workspace: null,
        role: null,
        schemaMissing: false,
        error: checkError.message,
      };
    }

    if (existingList && existingList.length > 0) {
      const existingId = String((existingList[0] as Record<string, unknown>).id);
      const { data: updated, error } = await supabase
        .from('workspaces')
        .update({
          name: data.workspaceName.trim(),
          industry: data.industry,
          team_size: data.teamSize,
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingId)
        .eq('owner_id', userId)
        .select('*')
        .maybeSingle();

      if (error) {
        return {
          workspace: null,
          role: null,
          schemaMissing: false,
          error: error.message,
        };
      }
      if (!updated) {
        return {
          workspace: null,
          role: null,
          schemaMissing: false,
          error: 'Unable to update existing workspace.',
        };
      }
      workspace = mapWorkspaceRow(updated as Record<string, unknown>);
    } else {
      const { data: created, error } = await supabase
        .from('workspaces')
        .insert({
          owner_id: userId,
          name: data.workspaceName.trim(),
          industry: data.industry,
          team_size: data.teamSize,
          support_email: userEmail || 'support@vireleo.com',
          onboarding_completed: true,
        })
        .select('*')
        .maybeSingle();

      if (error) {
        if (isSchemaMissingError(error)) {
          return { workspace: null, role: null, schemaMissing: true };
        }
        return {
          workspace: null,
          role: null,
          schemaMissing: false,
          error: error.message,
        };
      }
      if (!created) {
        return {
          workspace: null,
          role: null,
          schemaMissing: false,
          error: 'Unable to create workspace.',
        };
      }
      workspace = mapWorkspaceRow(created as Record<string, unknown>);
    }
  }

  if (!workspace) {
    return {
      workspace: null,
      role: null,
      schemaMissing: false,
      error: 'Unable to initialize workspace.',
    };
  }

  // Ensure user appears in workspace_members without creating duplicate rows
  const normalizedOwnerEmail = userEmail.trim().toLowerCase();
  const { data: existingMembers, error: memberLookupError } = await supabase
    .from('workspace_members')
    .select('id, user_id, email, role, status')
    .eq('workspace_id', workspace.id);

  let resolvedRole: TeamRole = workspace.ownerId === userId ? 'Admin' : 'Admin';

  if (!memberLookupError) {
    const memberRows = existingMembers ?? [];
    const linkedMember = memberRows.find((m) => m.user_id === userId);
    const unlinkedSameEmail = !linkedMember
      ? memberRows.find(
          (m) =>
            m.user_id === null &&
            normalizedOwnerEmail !== '' &&
            String(m.email ?? '').trim().toLowerCase() === normalizedOwnerEmail
        )
      : undefined;

    if (linkedMember) {
      resolvedRole = parseTeamRole(linkedMember.role) ?? resolvedRole;
    } else if (unlinkedSameEmail?.id) {
      const { data: linkedRow } = await supabase
        .from('workspace_members')
        .update({
          user_id: userId,
          role: 'Admin',
          status: 'active',
        })
        .eq('id', String(unlinkedSameEmail.id))
        .eq('workspace_id', workspace.id)
        .is('user_id', null)
        .select('role')
        .maybeSingle();
      resolvedRole = parseTeamRole(linkedRow?.role) ?? resolvedRole;
    } else if (workspace.ownerId === userId || memberRows.length === 0) {
      const { data: insertedMember } = await supabase
        .from('workspace_members')
        .insert({
          workspace_id: workspace.id,
          user_id: userId,
          name:
            userFullName ||
            normalizedOwnerEmail.split('@')[0] ||
            'Workspace Owner',
          email: normalizedOwnerEmail,
          role: 'Admin',
          status: 'active',
        })
        .select('role')
        .maybeSingle();
      resolvedRole = parseTeamRole(insertedMember?.role) ?? resolvedRole;
    }
  }

  // Upsert chatbot configuration
  const { error: botError } = await supabase
    .from('chatbot_configs')
    .upsert(
      {
        workspace_id: workspace.id,
        assistant_name: data.assistantName.trim(),
        greeting: data.welcomeGreeting.trim(),
        primary_goal: data.primaryGoal,
        tone: 'professional',
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'workspace_id' }
    )
    .select('workspace_id')
    .maybeSingle();

  if (botError) {
    return {
      workspace,
      role: resolvedRole,
      schemaMissing: isSchemaMissingError(botError),
      error: botError.message,
    };
  }

  // Seed default integrations if empty
  const { data: existingInts } = await supabase
    .from('integrations')
    .select('id')
    .eq('workspace_id', workspace.id)
    .limit(1);

  if (!existingInts || existingInts.length === 0) {
    await supabase.from('integrations').insert(
      DEFAULT_INTEGRATION_CATALOG.map((item) => ({
        workspace_id: workspace.id,
        provider_key: item.providerKey,
        name: item.name,
        category: item.category,
        description: item.description,
        state: item.state,
      }))
    );
  }

  // Optionally preload starter FAQs and sample workspace records if requested and empty
  if (data.preloadFaqs) {
    const { data: existingArticles } = await supabase
      .from('knowledge_articles')
      .select('id')
      .eq('workspace_id', workspace.id)
      .limit(1);

    if (!existingArticles || existingArticles.length === 0) {
      await supabase.from('knowledge_articles').insert([
        {
          workspace_id: workspace.id,
          title: 'Getting Started & Widget Installation',
          category: 'Guides',
          excerpt:
            'Step-by-step instructions to add the VIRELEO Assist snippet to your marketing site or web app.',
          published: true,
        },
        {
          workspace_id: workspace.id,
          title: 'Subscription Billing & Refund Policy',
          category: 'Policies',
          excerpt:
            'Details on monthly vs. annual billing cycles, invoice downloads, and the 14-day review policy.',
          published: true,
        },
        {
          workspace_id: workspace.id,
          title: 'How Lead Qualification Works',
          category: 'FAQs',
          excerpt:
            'Explains when the chatbot prompts visitors for contact information and routes inquiries.',
          published: true,
        },
      ]);
    }

    const { data: existingConvs } = await supabase
      .from('conversations')
      .select('id')
      .eq('workspace_id', workspace.id)
      .limit(1);

    if (!existingConvs || existingConvs.length === 0) {
      const { data: conv } = await supabase
        .from('conversations')
        .insert({
          workspace_id: workspace.id,
          visitor_name: 'Marcus Chen',
          visitor_email: 'marcus@northwindlabs.com',
          channel: 'Pricing Page',
          status: 'needs_reply',
        })
        .select('id')
        .maybeSingle();

      if (conv?.id) {
        await supabase.from('messages').insert([
          {
            workspace_id: workspace.id,
            conversation_id: conv.id,
            sender: 'visitor',
            author: 'Marcus Chen',
            body: 'Hi, do you support annual invoicing for teams with 15+ seats?',
          },
          {
            workspace_id: workspace.id,
            conversation_id: conv.id,
            sender: 'assistant',
            author: data.assistantName.trim() || 'VIRELEO Support Assistant',
            body: 'Yes, annual invoicing is available on our Growth and Enterprise plans. Leave your work email if you would like a custom quote.',
          },
        ]);

        await supabase.from('leads').insert({
          workspace_id: workspace.id,
          conversation_id: conv.id,
          name: 'Marcus Chen',
          email: 'marcus@northwindlabs.com',
          company: 'Northwind Labs',
          source: 'Pricing Chat',
          stage: 'new',
        });
      }
    }
  }

  return { workspace, role: resolvedRole, schemaMissing: false };
}

export async function getChatbotConfig(workspaceId: string): Promise<{
  config: ChatbotConfigRecord | null;
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { config: null, schemaMissing: false };
  }

  const { data, error } = await supabase
    .from('chatbot_configs')
    .select('*')
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (error) {
    if (isSchemaMissingError(error)) return { config: null, schemaMissing: true };
    return { config: null, schemaMissing: false, error: error.message };
  }

  if (!data) return { config: null, schemaMissing: false };

  return {
    config: {
      assistantName: String(data.assistant_name ?? 'VIRELEO Support Assistant'),
      greeting: String(
        data.greeting ??
          'Hello! Welcome to VIRELEO. How can I help you with our product or pricing today?'
      ),
      tone: (data.tone as ChatbotConfigRecord['tone']) ?? 'professional',
      fallbackMessage: String(
        data.fallback_message ??
          'Thanks for your question. Leave your email below and a specialist will follow up shortly.'
      ),
      primaryGoal: (data.primary_goal as ChatbotConfigRecord['primaryGoal']) ?? 'both',
      isActive: Boolean(data.is_active),
    },
    schemaMissing: false,
  };
}

export async function saveChatbotConfig(
  workspaceId: string,
  payload: ChatbotConfigRecord
): Promise<{ schemaMissing: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { schemaMissing: false };
  }

  const { data, error } = await supabase
    .from('chatbot_configs')
    .upsert(
      {
        workspace_id: workspaceId,
        assistant_name: payload.assistantName.trim(),
        greeting: payload.greeting.trim(),
        tone: payload.tone,
        fallback_message: payload.fallbackMessage.trim(),
        primary_goal: payload.primaryGoal,
        is_active: payload.isActive,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'workspace_id' }
    )
    .select('workspace_id')
    .maybeSingle();

  if (error) {
    if (isSchemaMissingError(error)) return { schemaMissing: true };
    return { schemaMissing: false, error: error.message };
  }

  if (!data) {
    return {
      schemaMissing: false,
      error: 'Unable to save chatbot configuration for this workspace.',
    };
  }

  return { schemaMissing: false };
}

export interface ChatbotUsedArticle {
  id: string;
  title: string;
  category: string;
}

export interface ChatbotReplyResult {
  reply: string | null;
  assistantName?: string;
  grounded: boolean;
  paused: boolean;
  usedArticles: ChatbotUsedArticle[];
  error?: string;
}

export async function generateWorkspaceChatbotReply(params: {
  workspaceId: string;
  message: string;
  conversationId?: string;
  history?: { sender: 'visitor' | 'assistant' | 'agent'; text: string }[];
}): Promise<ChatbotReplyResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      reply: null,
      grounded: false,
      paused: false,
      usedArticles: [],
      error: 'Supabase is not configured for live AI replies.',
    };
  }

  const trimmedMessage = params.message.trim();
  if (!trimmedMessage) {
    return {
      reply: null,
      grounded: false,
      paused: false,
      usedArticles: [],
      error: 'Please enter a question to test the AI assistant.',
    };
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  if (sessionError || !sessionData.session?.access_token) {
    return {
      reply: null,
      grounded: false,
      paused: false,
      usedArticles: [],
      error: 'Your session has expired. Please sign in again to test AI replies.',
    };
  }

  const accessToken = sessionData.session.access_token;

  try {
    const { data, error } = await supabase.functions.invoke('chatbot-reply', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: {
        workspaceId: params.workspaceId,
        message: trimmedMessage,
        ...(params.conversationId ? { conversationId: params.conversationId } : {}),
        ...(params.history ? { history: params.history } : {}),
      },
      timeout: 30000,
    });

    if (error) {
      let detailedMessage = error.message || 'Unable to generate AI response.';
      const errorWithContext = error as { name?: string; context?: Response };
      if (
        errorWithContext.context &&
        typeof errorWithContext.context.text === 'function'
      ) {
        try {
          const rawText = await errorWithContext.context.text();
          if (rawText) {
            try {
              const parsed = JSON.parse(rawText) as {
                error?: string;
                message?: string;
                msg?: string;
              };
              const extracted = parsed?.error || parsed?.message || parsed?.msg;
              if (extracted) {
                detailedMessage = extracted;
              }
            } catch {
              if (rawText.length < 300) {
                detailedMessage = rawText;
              }
            }
          }
        } catch {
          // Fall back to default error.message
        }
      } else if (
        detailedMessage.toLowerCase().includes('abort') ||
        detailedMessage.toLowerCase().includes('timeout') ||
        detailedMessage.toLowerCase().includes('timed out')
      ) {
        detailedMessage =
          'The AI request timed out waiting for the server. Please redeploy chatbot-reply or try again.';
      } else if (
        detailedMessage.toLowerCase().includes('failed to send a request')
      ) {
        detailedMessage =
          'The chatbot-reply Edge Function is not reachable yet. Deploy the Edge Function and configure GEMINI_API_KEY in Supabase secrets.';
      }

      return {
        reply: null,
        grounded: false,
        paused: false,
        usedArticles: [],
        error: detailedMessage,
      };
    }

    const payload = (data ?? {}) as {
      reply?: unknown;
      assistantName?: unknown;
      grounded?: unknown;
      paused?: unknown;
      usedArticles?: unknown;
      error?: unknown;
    };

    if (typeof payload.error === 'string' && payload.error.trim()) {
      return {
        reply: null,
        grounded: false,
        paused: false,
        usedArticles: [],
        error: payload.error,
      };
    }

    if (typeof payload.reply !== 'string' || !payload.reply.trim()) {
      return {
        reply: null,
        grounded: false,
        paused: false,
        usedArticles: [],
        error: 'The AI assistant returned an empty response.',
      };
    }

    const usedArticles: ChatbotUsedArticle[] = Array.isArray(payload.usedArticles)
      ? payload.usedArticles
          .filter(
            (item): item is Record<string, unknown> =>
              Boolean(item) && typeof item === 'object'
          )
          .map((item) => ({
            id: String(item.id ?? ''),
            title: String(item.title ?? ''),
            category: String(item.category ?? 'FAQs'),
          }))
          .filter((item) => item.id && item.title)
      : [];

    return {
      reply: payload.reply.trim(),
      assistantName:
        typeof payload.assistantName === 'string'
          ? payload.assistantName
          : undefined,
      grounded: Boolean(payload.grounded),
      paused: Boolean(payload.paused),
      usedArticles,
    };
  } catch (err) {
    return {
      reply: null,
      grounded: false,
      paused: false,
      usedArticles: [],
      error:
        err instanceof Error && err.message
          ? err.message
          : 'Unable to reach the AI assistant right now.',
    };
  }
}


function parseMessageSender(value: unknown): ChatMessage['sender'] {
  if (value === 'visitor' || value === 'assistant' || value === 'agent') {
    return value;
  }
  return 'visitor';
}

function parseThreadStatus(value: unknown): ThreadStatus {
  return value === 'resolved' ? 'resolved' : 'needs_reply';
}

export function mapMessageRow(rawMsg: Record<string, unknown>): ChatMessage {
  const createdAtIso = String(rawMsg.created_at ?? new Date().toISOString());
  return {
    id: String(rawMsg.id),
    sender: parseMessageSender(rawMsg.sender),
    author: String(rawMsg.author ?? 'Visitor'),
    text: String(rawMsg.body ?? ''),
    time: formatMessageTime(createdAtIso),
    createdAtIso,
  };
}

export function mapConversationRow(
  raw: Record<string, unknown>,
  messages: ChatMessage[] = []
): ConversationThread {
  const updatedAtIso = String(
    raw.updated_at ?? raw.created_at ?? new Date().toISOString()
  );
  return {
    id: String(raw.id),
    visitorName: String(raw.visitor_name ?? 'Visitor'),
    visitorEmail: String(raw.visitor_email ?? ''),
    channel: String(raw.channel ?? 'Website Widget'),
    status: parseThreadStatus(raw.status),
    updatedAt: formatRelativeTime(updatedAtIso),
    updatedAtIso,
    messages,
  };
}

export async function listConversations(workspaceId: string): Promise<{
  threads: ConversationThread[];
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { threads: [], schemaMissing: false };
  }

  const [{ data: convs, error: convErr }, { data: msgs, error: msgErr }] =
    await Promise.all([
      supabase
        .from('conversations')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('updated_at', { ascending: false }),
      supabase
        .from('messages')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: true }),
    ]);

  const err = convErr ?? msgErr;
  if (err) {
    if (isSchemaMissingError(err)) return { threads: [], schemaMissing: true };
    return { threads: [], schemaMissing: false, error: err.message };
  }

  const messagesByConv = new Map<string, ChatMessage[]>();
  for (const rawMsg of msgs ?? []) {
    const convId = String(rawMsg.conversation_id);
    const list = messagesByConv.get(convId) ?? [];
    list.push(mapMessageRow(rawMsg as Record<string, unknown>));
    messagesByConv.set(convId, list);
  }

  const threads: ConversationThread[] = (convs ?? []).map((raw) =>
    mapConversationRow(
      raw as Record<string, unknown>,
      messagesByConv.get(String(raw.id)) ?? []
    )
  );

  return { threads, schemaMissing: false };
}

export async function getConversationThread(
  workspaceId: string,
  conversationId: string
): Promise<{ thread: ConversationThread | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { thread: null };
  }

  const [{ data: conv, error: convErr }, { data: msgs, error: msgErr }] =
    await Promise.all([
      supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId)
        .eq('workspace_id', workspaceId)
        .maybeSingle(),
      supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: true }),
    ]);

  const err = convErr ?? msgErr;
  if (err) return { thread: null, error: err.message };
  if (!conv) return { thread: null };

  const mappedMessages = (msgs ?? []).map((rawMsg) =>
    mapMessageRow(rawMsg as Record<string, unknown>)
  );

  return {
    thread: mapConversationRow(conv as Record<string, unknown>, mappedMessages),
  };
}

export type InboxRealtimeEvent =
  | { type: 'conversation_upsert'; thread: ConversationThread }
  | { type: 'conversation_delete'; conversationId: string }
  | {
      type: 'message_upsert';
      conversationId: string;
      message: ChatMessage;
      createdAtIso: string;
    }
  | {
      type: 'message_delete';
      messageId: string;
      conversationId?: string;
    };

export interface WorkspaceInboxSubscriptionCallbacks {
  onEvent: (event: InboxRealtimeEvent) => void;
  onStatusChange?: (
    status: 'connecting' | 'connected' | 'reconnecting' | 'error',
    errorMessage?: string
  ) => void;
}

export function subscribeToWorkspaceInbox(
  workspaceId: string,
  callbacks: WorkspaceInboxSubscriptionCallbacks
): () => void {
  if (!isSupabaseConfigured || !supabase || !workspaceId) {
    return () => {};
  }

  const client = supabase;
  let disposed = false;
  let activeChannel: RealtimeChannel | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let reconnectAttempt = 0;

  const clearReconnectTimer = () => {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const cleanupActiveChannel = () => {
    if (activeChannel) {
      const channelToRemove = activeChannel;
      activeChannel = null;
      void client.removeChannel(channelToRemove).catch(() => undefined);
    }
  };

  const scheduleReconnect = () => {
    if (disposed || reconnectTimer !== null) return;
    const delayMs = Math.min(30000, 2000 * Math.pow(2, reconnectAttempt));
    reconnectAttempt += 1;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (!disposed) {
        void connect();
      }
    }, delayMs);
  };

  const connect = async () => {
    if (disposed) return;
    cleanupActiveChannel();

    callbacks.onStatusChange?.(
      reconnectAttempt > 0 ? 'reconnecting' : 'connecting'
    );

    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();
    if (disposed) return;

    if (sessionError || !sessionData.session?.access_token) {
      callbacks.onStatusChange?.(
        'error',
        'Authenticated session is required for real-time inbox updates.'
      );
      return;
    }

    try {
      await client.realtime.setAuth(sessionData.session.access_token);
    } catch {
      // Realtime client will fall back to existing auth state
    }

    if (disposed) return;

    const channelName = `workspace-inbox:${workspaceId}:${Date.now()}`;
    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => {
          if (disposed) return;

          if (payload.eventType === 'DELETE') {
            const oldRow = (payload.old ?? {}) as Record<string, unknown>;
            if (
              oldRow.workspace_id &&
              String(oldRow.workspace_id) !== workspaceId
            ) {
              return;
            }
            const convId = oldRow.id ? String(oldRow.id) : '';
            if (convId) {
              callbacks.onEvent({
                type: 'conversation_delete',
                conversationId: convId,
              });
            }
            return;
          }

          const newRow = (payload.new ?? {}) as Record<string, unknown>;
          if (!newRow.id || String(newRow.workspace_id ?? '') !== workspaceId) {
            return;
          }

          callbacks.onEvent({
            type: 'conversation_upsert',
            thread: mapConversationRow(newRow),
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `workspace_id=eq.${workspaceId}`,
        },
        (payload) => {
          if (disposed) return;

          if (payload.eventType === 'DELETE') {
            const oldRow = (payload.old ?? {}) as Record<string, unknown>;
            if (
              oldRow.workspace_id &&
              String(oldRow.workspace_id) !== workspaceId
            ) {
              return;
            }
            const messageId = oldRow.id ? String(oldRow.id) : '';
            if (!messageId) return;
            const conversationId = oldRow.conversation_id
              ? String(oldRow.conversation_id)
              : undefined;
            callbacks.onEvent({
              type: 'message_delete',
              messageId,
              conversationId,
            });
            return;
          }

          const newRow = (payload.new ?? {}) as Record<string, unknown>;
          if (
            !newRow.id ||
            !newRow.conversation_id ||
            String(newRow.workspace_id ?? '') !== workspaceId
          ) {
            return;
          }

          const mappedMsg = mapMessageRow(newRow);
          callbacks.onEvent({
            type: 'message_upsert',
            conversationId: String(newRow.conversation_id),
            message: mappedMsg,
            createdAtIso: mappedMsg.createdAtIso ?? new Date().toISOString(),
          });
        }
      );

    activeChannel = channel;

    channel.subscribe((status, err) => {
      if (disposed || activeChannel !== channel) return;

      if (status === 'SUBSCRIBED') {
        reconnectAttempt = 0;
        clearReconnectTimer();
        callbacks.onStatusChange?.('connected');
        return;
      }

      if (
        status === 'CHANNEL_ERROR' ||
        status === 'TIMED_OUT' ||
        status === 'CLOSED'
      ) {
        cleanupActiveChannel();
        callbacks.onStatusChange?.(
          status === 'CLOSED' ? 'reconnecting' : 'error',
          err?.message
        );
        scheduleReconnect();
      }
    });
  };

  void connect();

  return () => {
    disposed = true;
    clearReconnectTimer();
    cleanupActiveChannel();
  };
}

export async function toggleConversationStatus(
  workspaceId: string,
  conversationId: string,
  nextStatus: ThreadStatus
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return {};

  const { data, error } = await supabase
    .from('conversations')
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq('id', conversationId)
    .eq('workspace_id', workspaceId)
    .select('id')
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) {
    return {
      error: 'Conversation not found or you do not have permission to update it.',
    };
  }
  return {};
}

export async function sendConversationReply(params: {
  workspaceId: string;
  conversationId: string;
  author: string;
  body: string;
}): Promise<{ message: ChatMessage | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { message: null };

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('messages')
    .insert({
      workspace_id: params.workspaceId,
      conversation_id: params.conversationId,
      sender: 'agent',
      author: params.author,
      body: params.body.trim(),
    })
    .select('*')
    .maybeSingle();

  if (error) {
    return { message: null, error: error.message };
  }

  if (!data) {
    return {
      message: null,
      error: 'Unable to send reply to this conversation.',
    };
  }

  const { data: updatedConv, error: convUpdateError } = await supabase
    .from('conversations')
    .update({ updated_at: now })
    .eq('id', params.conversationId)
    .eq('workspace_id', params.workspaceId)
    .select('id')
    .maybeSingle();

  if (convUpdateError) {
    return {
      message: mapMessageRow(data as Record<string, unknown>),
      error: convUpdateError.message,
    };
  }

  if (!updatedConv) {
    return {
      message: null,
      error: 'Conversation not found in this workspace.',
    };
  }

  return {
    message: mapMessageRow(data as Record<string, unknown>),
  };
}

export async function listLeads(workspaceId: string): Promise<{
  leads: LeadItem[];
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { leads: [], schemaMissing: false };
  }

  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isSchemaMissingError(error)) return { leads: [], schemaMissing: true };
    return { leads: [], schemaMissing: false, error: error.message };
  }

  const leads: LeadItem[] = (data ?? []).map((row) => ({
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    company: String(row.company ?? 'Independent'),
    source: String(row.source ?? 'Website Chat'),
    stage: (row.stage as LeadStage) ?? 'new',
    capturedAt: formatRelativeTime(String(row.created_at ?? '')),
  }));

  return { leads, schemaMissing: false };
}

export async function createLead(
  workspaceId: string,
  payload: { name: string; email: string; company: string; source: string }
): Promise<{ lead: LeadItem | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { lead: null };

  const { data, error } = await supabase
    .from('leads')
    .insert({
      workspace_id: workspaceId,
      name: payload.name.trim(),
      email: payload.email.trim(),
      company: payload.company.trim() || 'Independent',
      source: payload.source,
      stage: 'new',
    })
    .select('*')
    .maybeSingle();

  if (error) return { lead: null, error: error.message };
  if (!data) {
    return {
      lead: null,
      error: 'Unable to save lead for this workspace.',
    };
  }

  return {
    lead: {
      id: String(data.id),
      name: String(data.name),
      email: String(data.email),
      company: String(data.company ?? 'Independent'),
      source: String(data.source ?? 'Website Chat'),
      stage: (data.stage as LeadStage) ?? 'new',
      capturedAt: 'Just now',
    },
  };
}

export async function updateLead(
  workspaceId: string,
  leadId: string,
  payload: {
    name: string;
    email: string;
    company: string;
    source: string;
    stage: LeadStage;
  }
): Promise<{ lead: LeadItem | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { lead: null };

  const cleanName = payload.name.trim();
  const cleanEmail = payload.email.trim();
  if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
    return {
      lead: null,
      error: 'Please provide a valid contact name and email address.',
    };
  }

  const validStage: LeadStage =
    payload.stage === 'qualified' || payload.stage === 'contacted'
      ? payload.stage
      : 'new';

  const { data, error } = await supabase
    .from('leads')
    .update({
      name: cleanName,
      email: cleanEmail,
      company: payload.company.trim() || 'Independent',
      source: payload.source,
      stage: validStage,
    })
    .eq('id', leadId)
    .eq('workspace_id', workspaceId)
    .select('*')
    .maybeSingle();

  if (error) return { lead: null, error: error.message };
  if (!data) {
    return {
      lead: null,
      error: 'Lead not found or you do not have permission to update it.',
    };
  }

  return {
    lead: {
      id: String(data.id),
      name: String(data.name),
      email: String(data.email),
      company: String(data.company ?? 'Independent'),
      source: String(data.source ?? 'Website Chat'),
      stage: (data.stage as LeadStage) ?? 'new',
      capturedAt: formatRelativeTime(String(data.created_at ?? '')),
    },
  };
}

export async function updateLeadStage(
  workspaceId: string,
  leadId: string,
  nextStage: LeadStage
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return {};

  const { data, error } = await supabase
    .from('leads')
    .update({ stage: nextStage })
    .eq('id', leadId)
    .eq('workspace_id', workspaceId)
    .select('id')
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) {
    return {
      error: 'Lead not found or you do not have permission to update it.',
    };
  }
  return {};
}

export async function deleteLead(
  workspaceId: string,
  leadId: string
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return {};

  const { data, error } = await supabase
    .from('leads')
    .delete()
    .eq('id', leadId)
    .eq('workspace_id', workspaceId)
    .select('id')
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) {
    return {
      error: 'Lead not found or only workspace Admins can delete leads.',
    };
  }
  return {};
}

export async function listKnowledgeArticles(
  workspaceId: string,
  options?: { publishedOnly?: boolean }
): Promise<{
  articles: KnowledgeArticle[];
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { articles: [], schemaMissing: false };
  }

  let query = supabase
    .from('knowledge_articles')
    .select('*')
    .eq('workspace_id', workspaceId);

  if (options?.publishedOnly) {
    query = query.eq('published', true);
  }

  const { data, error } = await query.order('updated_at', { ascending: false });

  if (error) {
    if (isSchemaMissingError(error)) {
      return { articles: [], schemaMissing: true };
    }
    return { articles: [], schemaMissing: false, error: error.message };
  }

  const articles: KnowledgeArticle[] = (data ?? []).map((row) => ({
    id: String(row.id),
    title: String(row.title),
    category: (row.category as ArticleCategory) ?? 'FAQs',
    excerpt: String(row.excerpt ?? ''),
    published: Boolean(row.published),
    updatedAt: formatRelativeTime(String(row.updated_at ?? row.created_at ?? '')),
  }));

  return { articles, schemaMissing: false };
}

export async function createKnowledgeArticle(
  workspaceId: string,
  payload: { title: string; category: ArticleCategory; excerpt: string }
): Promise<{ article: KnowledgeArticle | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { article: null };

  const { data, error } = await supabase
    .from('knowledge_articles')
    .insert({
      workspace_id: workspaceId,
      title: payload.title.trim(),
      category: payload.category,
      excerpt: payload.excerpt.trim(),
      published: true,
    })
    .select('*')
    .maybeSingle();

  if (error) return { article: null, error: error.message };
  if (!data) {
    return {
      article: null,
      error: 'Unable to publish knowledge article for this workspace.',
    };
  }

  return {
    article: {
      id: String(data.id),
      title: String(data.title),
      category: (data.category as ArticleCategory) ?? 'FAQs',
      excerpt: String(data.excerpt),
      published: Boolean(data.published),
      updatedAt: 'Just now',
    },
  };
}

export async function updateKnowledgeArticle(
  workspaceId: string,
  articleId: string,
  payload: { title: string; category: ArticleCategory; excerpt: string }
): Promise<{ article: KnowledgeArticle | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { article: null };

  const cleanTitle = payload.title.trim();
  const cleanExcerpt = payload.excerpt.trim();
  if (!cleanTitle || !cleanExcerpt) {
    return {
      article: null,
      error: 'Article title and answer summary are required.',
    };
  }

  const validCategory: ArticleCategory =
    payload.category === 'Policies' || payload.category === 'Guides'
      ? payload.category
      : 'FAQs';

  const { data, error } = await supabase
    .from('knowledge_articles')
    .update({
      title: cleanTitle,
      category: validCategory,
      excerpt: cleanExcerpt,
      updated_at: new Date().toISOString(),
    })
    .eq('id', articleId)
    .eq('workspace_id', workspaceId)
    .select('*')
    .maybeSingle();

  if (error) return { article: null, error: error.message };
  if (!data) {
    return {
      article: null,
      error: 'Article not found or you do not have permission to update it.',
    };
  }

  return {
    article: {
      id: String(data.id),
      title: String(data.title),
      category: (data.category as ArticleCategory) ?? 'FAQs',
      excerpt: String(data.excerpt ?? ''),
      published: Boolean(data.published),
      updatedAt: formatRelativeTime(String(data.updated_at ?? data.created_at ?? '')),
    },
  };
}

export async function toggleArticlePublished(
  workspaceId: string,
  articleId: string,
  published: boolean
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return {};

  const { data, error } = await supabase
    .from('knowledge_articles')
    .update({ published, updated_at: new Date().toISOString() })
    .eq('id', articleId)
    .eq('workspace_id', workspaceId)
    .select('id')
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) {
    return {
      error: 'Article not found or you do not have permission to update it.',
    };
  }
  return {};
}

export async function deleteKnowledgeArticle(
  workspaceId: string,
  articleId: string
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return {};

  const { data, error } = await supabase
    .from('knowledge_articles')
    .delete()
    .eq('id', articleId)
    .eq('workspace_id', workspaceId)
    .select('id')
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) {
    return {
      error: 'Article not found or you do not have permission to delete it.',
    };
  }
  return {};
}

export async function listTeamMembers(workspaceId: string): Promise<{
  members: TeamMember[];
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { members: [], schemaMissing: false };
  }

  const { data, error } = await supabase
    .from('workspace_members')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true });

  if (error) {
    if (isSchemaMissingError(error)) return { members: [], schemaMissing: true };
    return { members: [], schemaMissing: false, error: error.message };
  }

  const members: TeamMember[] = (data ?? []).map((row) => ({
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : null,
    name: String(row.name),
    email: String(row.email),
    role: parseTeamRole(row.role) ?? 'Support Agent',
    status: (row.status as TeamMember['status']) ?? 'pending',
  }));

  return { members, schemaMissing: false };
}

export async function inviteTeamMember(
  workspaceId: string,
  payload: { name: string; email: string; role: TeamRole }
): Promise<{ member: TeamMember | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { member: null };

  const normalizedEmail = payload.email.trim().toLowerCase();

  const { data: existingRows, error: checkError } = await supabase
    .from('workspace_members')
    .select('id, email')
    .eq('workspace_id', workspaceId);

  if (checkError) {
    return { member: null, error: checkError.message };
  }

  const duplicate = (existingRows ?? []).some(
    (row) => String(row.email ?? '').trim().toLowerCase() === normalizedEmail
  );
  if (duplicate) {
    return {
      member: null,
      error: 'A team member with this email already exists in this workspace.',
    };
  }

  const { data, error } = await supabase
    .from('workspace_members')
    .insert({
      workspace_id: workspaceId,
      name: payload.name.trim(),
      email: normalizedEmail,
      role: payload.role,
      status: 'pending',
    })
    .select('*')
    .maybeSingle();

  if (error) return { member: null, error: error.message };
  if (!data) {
    return {
      member: null,
      error: 'Unable to invite team member for this workspace.',
    };
  }

  return {
    member: {
      id: String(data.id),
      userId: data.user_id ? String(data.user_id) : null,
      name: String(data.name),
      email: String(data.email),
      role: parseTeamRole(data.role) ?? 'Support Agent',
      status: (data.status as TeamMember['status']) ?? 'pending',
    },
  };
}

export async function updateTeamMemberRole(
  workspaceId: string,
  memberId: string,
  nextRole: TeamRole
): Promise<{ member: TeamMember | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { member: null };

  const validRole = parseTeamRole(nextRole);
  if (!validRole) {
    return { member: null, error: 'Please select a valid workspace role.' };
  }

  const [{ data: workspaceRow, error: workspaceError }, { data: targetRow, error: targetError }] =
    await Promise.all([
      supabase
        .from('workspaces')
        .select('id, owner_id')
        .eq('id', workspaceId)
        .maybeSingle(),
      supabase
        .from('workspace_members')
        .select('id, workspace_id, user_id, name, email, role, status')
        .eq('id', memberId)
        .eq('workspace_id', workspaceId)
        .maybeSingle(),
    ]);

  if (workspaceError) return { member: null, error: workspaceError.message };
  if (targetError) return { member: null, error: targetError.message };
  if (!targetRow) {
    return {
      member: null,
      error: 'Team member not found or you do not have permission to update roles.',
    };
  }

  if (
    workspaceRow?.owner_id &&
    targetRow.user_id &&
    String(workspaceRow.owner_id) === String(targetRow.user_id)
  ) {
    return {
      member: null,
      error: 'The workspace owner role must remain Admin and cannot be modified here.',
    };
  }

  const { data, error } = await supabase
    .from('workspace_members')
    .update({ role: validRole })
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)
    .select('*')
    .maybeSingle();

  if (error) return { member: null, error: error.message };
  if (!data) {
    return {
      member: null,
      error: 'Team member not found or cannot be updated with your permissions.',
    };
  }

  return {
    member: {
      id: String(data.id),
      userId: data.user_id ? String(data.user_id) : null,
      name: String(data.name),
      email: String(data.email),
      role: parseTeamRole(data.role) ?? validRole,
      status: (data.status as TeamMember['status']) ?? 'pending',
    },
  };
}

export async function removeTeamMember(
  workspaceId: string,
  memberId: string
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return {};

  const { data, error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)
    .select('id')
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) {
    return {
      error: 'Team member not found or cannot be removed with your permissions.',
    };
  }
  return {};
}

export async function listIntegrations(workspaceId: string): Promise<{
  integrations: IntegrationRecord[];
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { integrations: [], schemaMissing: false };
  }

  const { data, error } = await supabase
    .from('integrations')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('provider_key', { ascending: true });

  if (error) {
    if (isSchemaMissingError(error)) {
      return { integrations: [], schemaMissing: true };
    }
    return { integrations: [], schemaMissing: false, error: error.message };
  }

  if (!data || data.length === 0) {
    return {
      integrations: DEFAULT_INTEGRATION_CATALOG.map((item) => ({
        id: `default-${item.providerKey}`,
        ...item,
      })),
      schemaMissing: false,
    };
  }

  const orderMap = new Map(
    DEFAULT_INTEGRATION_CATALOG.map((item, index) => [item.providerKey, index])
  );

  const mapped: IntegrationRecord[] = data
    .map((row) => ({
      id: String(row.id),
      providerKey: String(row.provider_key),
      name: String(row.name),
      category: String(row.category),
      description: String(row.description),
      state: (row.state as IntegrationState) ?? 'available',
    }))
    .sort(
      (a, b) =>
        (orderMap.get(a.providerKey) ?? 99) - (orderMap.get(b.providerKey) ?? 99)
    );

  return { integrations: mapped, schemaMissing: false };
}

export async function upsertIntegrationState(
  workspaceId: string,
  item: IntegrationRecord,
  nextState: IntegrationState
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return {};

  const { data, error } = await supabase
    .from('integrations')
    .upsert(
      {
        workspace_id: workspaceId,
        provider_key: item.providerKey,
        name: item.name,
        category: item.category,
        description: item.description,
        state: nextState,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'workspace_id,provider_key' }
    )
    .select('id')
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) {
    return {
      error: 'Unable to update integration settings for this workspace.',
    };
  }
  return {};
}

export async function getUserProfile(userId: string): Promise<{
  profile: ProfileRecord | null;
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { profile: null, schemaMissing: false };
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user || authData.user.id !== userId) {
    return {
      profile: null,
      schemaMissing: false,
      error: 'Unable to verify your authenticated session.',
    };
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, company_name, updated_at')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (error) {
    if (isSchemaMissingError(error)) {
      return { profile: null, schemaMissing: true };
    }
    return { profile: null, schemaMissing: false, error: error.message };
  }

  if (!data) {
    return { profile: null, schemaMissing: false };
  }

  return {
    profile: {
      id: String(data.id),
      fullName: String(data.full_name ?? ''),
      email: String(data.email ?? authData.user.email ?? ''),
      companyName: String(data.company_name ?? ''),
      updatedAt: String(data.updated_at ?? ''),
    },
    schemaMissing: false,
  };
}

export async function updateUserProfile(
  userId: string,
  payload: { fullName: string; companyName: string }
): Promise<{ profile: ProfileRecord | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { profile: null };

  const cleanFullName = payload.fullName.trim();
  const cleanCompanyName = payload.companyName.trim();
  if (!cleanFullName) {
    return { profile: null, error: 'Full name cannot be empty.' };
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user || authData.user.id !== userId) {
    return {
      profile: null,
      error: 'You can only update your own authenticated profile.',
    };
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: authData.user.id,
        full_name: cleanFullName,
        email: authData.user.email ?? '',
        company_name: cleanCompanyName,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    .select('id, full_name, email, company_name, updated_at')
    .maybeSingle();

  if (error) return { profile: null, error: error.message };
  if (!data) {
    return {
      profile: null,
      error: 'Profile not found or you do not have permission to update it.',
    };
  }

  return {
    profile: {
      id: String(data.id),
      fullName: String(data.full_name ?? cleanFullName),
      email: String(data.email ?? authData.user.email ?? ''),
      companyName: String(data.company_name ?? cleanCompanyName),
      updatedAt: String(data.updated_at ?? ''),
    },
  };
}

export async function updateWorkspaceSettings(
  workspaceId: string,
  payload: {
    name: string;
    supportEmail: string;
    defaultLanguage: string;
    businessHours: string;
  }
): Promise<{ workspace: WorkspaceRecord | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { workspace: null };

  const { data, error } = await supabase
    .from('workspaces')
    .update({
      name: payload.name.trim(),
      support_email: payload.supportEmail.trim(),
      default_language: payload.defaultLanguage,
      business_hours: payload.businessHours,
      updated_at: new Date().toISOString(),
    })
    .eq('id', workspaceId)
    .select('*')
    .maybeSingle();

  if (error) return { workspace: null, error: error.message };
  if (!data) {
    return {
      workspace: null,
      error: 'Workspace not found or you do not have permission to update settings.',
    };
  }

  return { workspace: mapWorkspaceRow(data as Record<string, unknown>) };
}

export async function getWorkspaceStatusCounts(workspaceId: string): Promise<{
  connectedIntegrations: number;
  teamCount: number;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { connectedIntegrations: 0, teamCount: 0 };
  }

  const [{ count: connectedCount }, { count: teamCount }] = await Promise.all([
    supabase
      .from('integrations')
      .select('id', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId)
      .eq('state', 'connected'),
    supabase
      .from('workspace_members')
      .select('id', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId),
  ]);

  return {
    connectedIntegrations: connectedCount ?? 0,
    teamCount: teamCount ?? 0,
  };
}

export async function getDashboardSnapshot(
  workspaceId: string,
  options?: { publishedArticlesOnly?: boolean }
): Promise<{
  snapshot: DashboardSnapshot | null;
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { snapshot: null, schemaMissing: false };
  }

  let articlesQuery = supabase
    .from('knowledge_articles')
    .select('*')
    .eq('workspace_id', workspaceId);

  if (options?.publishedArticlesOnly) {
    articlesQuery = articlesQuery.eq('published', true);
  }

  const [
    { data: chatbotRow, error: botErr },
    { data: convRows, error: convErr },
    { data: leadRows, error: leadErr },
    { data: articleRows, error: artErr },
    { data: memberRows, error: memErr },
  ] = await Promise.all([
    supabase
      .from('chatbot_configs')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle(),
    supabase
      .from('conversations')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('leads')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false }),
    articlesQuery.order('updated_at', { ascending: false }),
    supabase
      .from('workspace_members')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false }),
  ]);

  const firstErr = botErr ?? convErr ?? leadErr ?? artErr ?? memErr;
  if (firstErr) {
    if (isSchemaMissingError(firstErr)) {
      return { snapshot: null, schemaMissing: true };
    }
    return { snapshot: null, schemaMissing: false, error: firstErr.message };
  }

  const totalConvs = convRows?.length ?? 0;
  const needsReply = (convRows ?? []).filter(
    (c) => c.status === 'needs_reply'
  ).length;
  const resolvedCount = (convRows ?? []).filter(
    (c) => c.status === 'resolved'
  ).length;
  const resolutionRate =
    totalConvs > 0 ? Math.round((resolvedCount / totalConvs) * 100) : 0;

  const totalLeads = leadRows?.length ?? 0;
  const newLeads = (leadRows ?? []).filter((l) => l.stage === 'new').length;

  const totalArticles = articleRows?.length ?? 0;
  const publishedArticles = (articleRows ?? []).filter((a) => a.published).length;

  const isBotActive = chatbotRow ? Boolean(chatbotRow.is_active) : true;

  const recentActivity: DashboardSnapshot['recentActivity'] = [];

  for (const lead of (leadRows ?? []).slice(0, 2)) {
    recentActivity.push({
      id: `lead-${String(lead.id)}`,
      title: `Lead captured: ${String(lead.name)} (${String(lead.company || 'Independent')})`,
      category: 'Leads',
      timestamp: formatRelativeTime(String(lead.created_at ?? '')),
      path: '/leads',
    });
  }

  for (const conv of (convRows ?? []).slice(0, 2)) {
    recentActivity.push({
      id: `conv-${String(conv.id)}`,
      title: `${String(conv.visitor_name)} via ${String(conv.channel)}`,
      category: 'Conversations',
      timestamp: formatRelativeTime(String(conv.updated_at ?? conv.created_at ?? '')),
      path: '/conversations',
    });
  }

  for (const art of (articleRows ?? []).slice(0, 2)) {
    recentActivity.push({
      id: `art-${String(art.id)}`,
      title: `${String(art.title)} ${art.published ? 'published' : 'saved as draft'}`,
      category: 'Knowledge Base',
      timestamp: formatRelativeTime(String(art.updated_at ?? art.created_at ?? '')),
      path: '/knowledge-base',
    });
  }

  if (recentActivity.length < 5 && memberRows && memberRows.length > 0) {
    const member = memberRows[0];
    recentActivity.push({
      id: `member-${String(member.id)}`,
      title: `${String(member.role)} access for ${String(member.name)}`,
      category: 'Team Management',
      timestamp: formatRelativeTime(String(member.created_at ?? '')),
      path: '/team',
    });
  }

  return {
    snapshot: {
      chatbotStatus: {
        variant: isBotActive ? 'active' : 'warning',
        statusLabel: isBotActive ? 'Active' : 'Paused',
        summary: isBotActive
          ? `${String(chatbotRow?.assistant_name ?? 'VIRELEO Support Assistant')} is live and ready to answer visitor questions and capture leads.`
          : 'Your assistant is currently paused. Visitors will see your fallback message until you resume it.',
        channelLabel: 'Website Widget',
        coverageLabel: `${publishedArticles} Knowledge ${
          publishedArticles === 1 ? 'Article' : 'Articles'
        } Linked`,
      },
      metrics: [
        {
          id: 'active-conversations',
          label: 'Total conversations',
          value: String(totalConvs),
          context:
            needsReply > 0
              ? `${needsReply} awaiting team reply`
              : totalConvs === 0
                ? 'Waiting for first chat'
                : 'All threads resolved',
        },
        {
          id: 'captured-leads',
          label: 'Captured leads',
          value: String(totalLeads),
          context:
            newLeads > 0
              ? `${newLeads} new ${newLeads === 1 ? 'inquiry' : 'inquiries'} awaiting review`
              : 'From chat & demo forms',
        },
        {
          id: 'resolution-rate',
          label: 'Resolved rate',
          value: `${resolutionRate}%`,
          context:
            totalConvs > 0
              ? `${resolvedCount} of ${totalConvs} resolved`
              : 'No resolved chats yet',
        },
        {
          id: 'knowledge-articles',
          label: 'Knowledge articles',
          value: String(totalArticles),
          context: `${publishedArticles} published for AI`,
        },
      ],
      recentActivity: recentActivity.slice(0, 5),
    },
    schemaMissing: false,
  };
}

function parseLocalDateBoundary(
  dateStr: string,
  boundary: 'start' | 'end'
): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed =
    boundary === 'start'
      ? new Date(year, month, day, 0, 0, 0, 0)
      : new Date(year, month, day, 23, 59, 59, 999);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export async function getAnalyticsSnapshot(
  workspaceId: string,
  range: AnalyticsQueryRange
): Promise<{
  snapshot: AnalyticsSnapshot | null;
  schemaMissing: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { snapshot: null, schemaMissing: false };
  }

  let sinceIso: string;
  let untilIso: string;
  let rangeNote: string;
  let dateRangeLabel: string;

  if (typeof range === 'string') {
    const days = range === '7d' ? 7 : 30;
    const now = new Date();
    sinceIso = new Date(now.getTime() - days * 86400000).toISOString();
    untilIso = now.toISOString();
    rangeNote = `Recorded in last ${days} days`;
    dateRangeLabel = `Last ${days} days`;
  } else {
    const start = parseLocalDateBoundary(range.startDate, 'start');
    const end = parseLocalDateBoundary(range.endDate, 'end');
    if (!start || !end) {
      return {
        snapshot: null,
        schemaMissing: false,
        error: 'Please enter valid start and end dates.',
      };
    }
    if (start.getTime() > end.getTime()) {
      return {
        snapshot: null,
        schemaMissing: false,
        error: 'Start date must be on or before end date.',
      };
    }
    sinceIso = start.toISOString();
    untilIso = end.toISOString();
    dateRangeLabel = `${range.startDate} to ${range.endDate}`;
    rangeNote = `Recorded ${dateRangeLabel}`;
  }

  const [{ data: convs, error: convErr }, { data: leads, error: leadErr }] =
    await Promise.all([
      supabase
        .from('conversations')
        .select('id, channel, status, created_at')
        .eq('workspace_id', workspaceId)
        .gte('created_at', sinceIso)
        .lte('created_at', untilIso),
      supabase
        .from('leads')
        .select('id, source, stage, created_at')
        .eq('workspace_id', workspaceId)
        .gte('created_at', sinceIso)
        .lte('created_at', untilIso),
    ]);

  const err = convErr ?? leadErr;
  if (err) {
    if (isSchemaMissingError(err)) return { snapshot: null, schemaMissing: true };
    return { snapshot: null, schemaMissing: false, error: err.message };
  }

  const totalConvs = convs?.length ?? 0;
  const resolvedConvs = (convs ?? []).filter((c) => c.status === 'resolved').length;
  const totalLeads = leads?.length ?? 0;
  const qualifiedLeads = (leads ?? []).filter((l) => l.stage === 'qualified').length;

  if (totalConvs === 0 && totalLeads === 0) {
    return { snapshot: null, schemaMissing: false };
  }

  const resolutionPct =
    totalConvs > 0 ? Math.round((resolvedConvs / totalConvs) * 100) : 0;
  const conversionPct =
    totalConvs > 0 ? ((totalLeads / totalConvs) * 100).toFixed(1) : '0.0';

  const channelCounts = new Map<string, number>();
  for (const c of convs ?? []) {
    const channel = String(c.channel ?? 'Website Widget');
    channelCounts.set(channel, (channelCounts.get(channel) ?? 0) + 1);
  }

  const leadSourceCounts = new Map<string, number>();
  for (const l of leads ?? []) {
    const source = String(l.source ?? 'Website Chat');
    leadSourceCounts.set(source, (leadSourceCounts.get(source) ?? 0) + 1);
  }

  const topics =
    totalConvs > 0
      ? Array.from(channelCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([channel, count]) => ({
            topic: channel,
            count: `${count} ${count === 1 ? 'chat' : 'chats'}`,
            share: Math.max(5, Math.round((count / totalConvs) * 100)),
          }))
      : Array.from(leadSourceCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([source, count]) => ({
            topic: `Lead source: ${source}`,
            count: `${count} ${count === 1 ? 'lead' : 'leads'}`,
            share: Math.max(5, Math.round((count / totalLeads) * 100)),
          }));

  return {
    snapshot: {
      dateRangeLabel,
      metrics: [
        {
          label: 'Total conversations',
          value: String(totalConvs),
          note: rangeNote,
        },
        {
          label: 'Resolved conversations',
          value: `${resolutionPct}%`,
          note: `${resolvedConvs} marked resolved`,
        },
        {
          label: 'Captured leads',
          value: String(totalLeads),
          note: `${qualifiedLeads} qualified · ${conversionPct}% chat-to-lead`,
        },
        {
          label: 'Active channels',
          value: String(channelCounts.size),
          note:
            channelCounts.size > 0
              ? 'Reporting live conversation traffic'
              : 'Lead capture activity only',
        },
      ],
      topics,
    },
    schemaMissing: false,
  };
}
