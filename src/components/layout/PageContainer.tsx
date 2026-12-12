import React from 'react';

export interface PageContainerProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function PageContainer({
  title,
  description,
  action,
  children,
  className = '',
}: PageContainerProps) {
  return (
    <div
      className={`w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 ${className}`}
    >
      {title || description || action ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 mb-6 border-b border-slate-200/80">
          <div className="min-w-0">
            {title ? (
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 text-balance">
                {title}
              </h1>
            ) : null}
            {description ? (
              <p className="mt-1 text-sm text-slate-600 max-w-2xl leading-relaxed">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}

      {children}
    </div>
  );
}
