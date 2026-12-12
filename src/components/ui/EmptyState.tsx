import React from 'react';
import { StatusIndicator, type StatusVariant } from './StatusIndicator';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  status?: {
    variant: StatusVariant;
    label: string;
  };
  actions?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  status,
  actions,
}: EmptyStateProps) {
  return (
    <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] px-6 py-12 sm:px-10 sm:py-14 flex flex-col items-center text-center">
      <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center mb-4">
        {icon}
      </div>

      {status ? (
        <div className="mb-2">
          <StatusIndicator variant={status.variant} label={status.label} />
        </div>
      ) : null}

      <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
        {title}
      </h2>

      <p className="mt-2 text-sm text-slate-600 max-w-md leading-relaxed">
        {description}
      </p>

      {actions ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
