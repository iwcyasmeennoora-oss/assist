import {
  BarChart3,
  BookOpen,
  Bot,
  LayoutDashboard,
  MessageSquare,
  Plug,
  Settings,
  UserCheck,
  Users,
} from 'lucide-react';
import type { NavItem } from '../types/navigation';

export const DASHBOARD_NAV_ITEM: NavItem = {
  id: 'dashboard',
  label: 'Dashboard',
  path: '/dashboard',
  icon: LayoutDashboard,
  description: 'Workspace overview, assistant status, and recent activity.',
};

export const FEATURE_NAV_ITEMS: NavItem[] = [
  {
    id: 'chatbot',
    label: 'AI Chatbot',
    path: '/chatbot',
    icon: Bot,
    description: 'Configure and preview the customer-facing chatbot.',
  },
  {
    id: 'conversations',
    label: 'Conversations',
    path: '/conversations',
    icon: MessageSquare,
    description: 'View customer chats and reply to them.',
  },
  {
    id: 'leads',
    label: 'Leads',
    path: '/leads',
    icon: Users,
    description: 'Capture and manage potential customers.',
  },
  {
    id: 'knowledge-base',
    label: 'Knowledge Base',
    path: '/knowledge-base',
    icon: BookOpen,
    description: 'Add FAQs, policies, and business information.',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    icon: BarChart3,
    description: 'View simple performance metrics and reports.',
  },
  {
    id: 'team',
    label: 'Team Management',
    path: '/team',
    icon: UserCheck,
    description: 'Manage team members and their access.',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    path: '/integrations',
    icon: Plug,
    description: 'Connect website widgets and third-party tools.',
  },
];

export const SETTINGS_NAV_ITEM: NavItem = {
  id: 'settings',
  label: 'Settings',
  path: '/settings',
  icon: Settings,
  description: 'Manage workspace and account preferences.',
};

export const ALL_NAV_ITEMS: NavItem[] = [
  DASHBOARD_NAV_ITEM,
  ...FEATURE_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
];

export const EIGHT_FEATURE_ITEMS: NavItem[] = [
  ...FEATURE_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
];

export function getRouteMeta(pathname: string): {
  title: string;
  description: string;
} {
  const match = ALL_NAV_ITEMS.find((item) => item.path === pathname);
  if (match) {
    return { title: match.label, description: match.description };
  }
  return {
    title: 'Page Not Found',
    description: 'The requested page could not be found.',
  };
}
