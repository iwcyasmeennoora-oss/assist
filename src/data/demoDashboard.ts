import type { AppRoutePath } from '../types/navigation';
import type { StatusVariant } from '../components/ui/StatusIndicator';

export interface SummaryMetric {
  id: string;
  label: string;
  value: string;
  context: string;
}

export interface RecentActivityItem {
  id: string;
  title: string;
  category: string;
  timestamp: string;
  path: AppRoutePath;
}

export interface ChatbotStatusSummary {
  variant: StatusVariant;
  statusLabel: string;
  summary: string;
  channelLabel: string;
  coverageLabel: string;
}

export const DASHBOARD_CHATBOT_STATUS: ChatbotStatusSummary = {
  variant: 'active',
  statusLabel: 'Active',
  summary:
    'Your customer-facing assistant is ready to greet website visitors, answer common questions, and capture lead details.',
  channelLabel: 'Website Widget',
  coverageLabel: '14 Knowledge Articles Linked',
};

export const DASHBOARD_SUMMARY_METRICS: SummaryMetric[] = [
  {
    id: 'active-conversations',
    label: 'Active conversations',
    value: '24',
    context: '6 awaiting team reply',
  },
  {
    id: 'captured-leads',
    label: 'Captured leads',
    value: '18',
    context: '5 new inquiries this week',
  },
  {
    id: 'resolution-rate',
    label: 'Automated resolution',
    value: '84%',
    context: 'Answered without handoff',
  },
  {
    id: 'knowledge-articles',
    label: 'Knowledge articles',
    value: '14',
    context: 'FAQs and policies active',
  },
];

export const DASHBOARD_RECENT_ACTIVITY: RecentActivityItem[] = [
  {
    id: 'act-1',
    title: 'New lead captured from Enterprise Pricing inquiry',
    category: 'Leads',
    timestamp: '12 min ago',
    path: '/leads',
  },
  {
    id: 'act-2',
    title: 'Refund policy question answered automatically',
    category: 'Conversations',
    timestamp: '38 min ago',
    path: '/conversations',
  },
  {
    id: 'act-3',
    title: 'Shipping & Delivery FAQ published to Knowledge Base',
    category: 'Knowledge Base',
    timestamp: '2 hours ago',
    path: '/knowledge-base',
  },
  {
    id: 'act-4',
    title: 'Website chat widget snippet verified',
    category: 'Integrations',
    timestamp: 'Yesterday',
    path: '/integrations',
  },
  {
    id: 'act-5',
    title: 'Support specialist role assigned to Elena Vance',
    category: 'Team Management',
    timestamp: '2 days ago',
    path: '/team',
  },
];
