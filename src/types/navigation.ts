import type { LucideIcon } from 'lucide-react';

export type AppRoutePath =
  | '/'
  | '/login'
  | '/signup'
  | '/onboarding'
  | '/dashboard'
  | '/chatbot'
  | '/conversations'
  | '/leads'
  | '/knowledge-base'
  | '/analytics'
  | '/team'
  | '/integrations'
  | '/settings';

export interface NavItem {
  id: string;
  label: string;
  path: AppRoutePath;
  icon: LucideIcon;
  description: string;
}
