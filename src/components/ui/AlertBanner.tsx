import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type AlertVariant = 'success' | 'warning' | 'error' | 'info';

export interface AlertBannerProps {
  variant: AlertVariant;
  title?: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
}

const ALERT_STYLES: Record<
  AlertVariant,
  {
    container: string;
    iconColor: string;
    titleColor: string;
    textColor: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  success: {
    container: 'bg-emerald-50/80 border-emerald-200',
    iconColor: 'text-emerald-700',
    titleColor: 'text-emerald-950',
    textColor: 'text-emerald-800',
    icon: CheckCircle2,
  },
  warning: {
    container: 'bg-amber-50/80 border-amber-200',
    iconColor: 'text-amber-700',
    titleColor: 'text-amber-950',
    textColor: 'text-amber-900',
    icon: AlertTriangle,
  },
  error: {
    container: 'bg-red-50/80 border-red-200',
    iconColor: 'text-red-700',
    titleColor: 'text-red-950',
    textColor: 'text-red-800',
    icon: AlertCircle,
  },
  info: {
    container: 'bg-teal-50/70 border-teal-200',
    iconColor: 'text-teal-700',
    titleColor: 'text-slate-900',
    textColor: 'text-slate-700',
    icon: Info,
  },
};

export function AlertBanner({
  variant,
  title,
  message,
  onDismiss,
  className = '',
}: AlertBannerProps) {
  const styles = ALERT_STYLES[variant];
  const Icon = styles.icon;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${styles.container} ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon
          className={`w-4 h-4 mt-0.5 shrink-0 ${styles.iconColor}`}
          aria-hidden="true"
        />
        <div className="min-w-0">
          {title ? (
            <p className={`font-semibold ${styles.titleColor}`}>{title}</p>
          ) : null}
          <p className={`${styles.textColor} ${title ? 'mt-0.5' : ''}`}>
            {message}
          </p>
        </div>
      </div>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 -mr-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-black/5 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
