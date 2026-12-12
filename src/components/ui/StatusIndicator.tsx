import React from 'react';
import { AlertCircle, CheckCircle2, Clock, PauseCircle, XCircle } from 'lucide-react';

export type StatusVariant = 'active' | 'inactive' | 'pending' | 'warning' | 'error';

export interface StatusIndicatorProps {
  variant: StatusVariant;
  label: string;
  className?: string;
}

const STATUS_STYLES: Record<
  StatusVariant,
  { text: string; icon: React.ComponentType<{ className?: string }> }
> = {
  active: {
    text: 'text-teal-700',
    icon: CheckCircle2,
  },
  inactive: {
    text: 'text-slate-500',
    icon: PauseCircle,
  },
  pending: {
    text: 'text-sky-700',
    icon: Clock,
  },
  warning: {
    text: 'text-amber-700',
    icon: AlertCircle,
  },
  error: {
    text: 'text-red-700',
    icon: XCircle,
  },
};

export function StatusIndicator({
  variant,
  label,
  className = '',
}: StatusIndicatorProps) {
  const { text, icon: Icon } = STATUS_STYLES[variant];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 ${text} ${className}`}
    >
      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
