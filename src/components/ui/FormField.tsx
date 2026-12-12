import React from 'react';

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  hint,
  error,
  required = false,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={id}
        className="text-sm font-medium text-slate-800 flex items-center gap-1"
      >
        <span>{label}</span>
        {required ? (
          <span className="text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

const INPUT_BASE_CLASSES =
  'w-full min-h-[42px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.02)] placeholder:text-slate-400 transition-colors focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15 disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed read-only:bg-slate-50 read-only:text-slate-700';

export type TextInputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function TextInput({ className = '', ...props }: TextInputProps) {
  return <input className={`${INPUT_BASE_CLASSES} ${className}`} {...props} />;
}

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className = '', rows = 4, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={`${INPUT_BASE_CLASSES} py-2.5 min-h-[96px] resize-y ${className}`}
      {...props}
    />
  );
}

export type SelectInputProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export function SelectInput({
  className = '',
  children,
  ...props
}: SelectInputProps) {
  return (
    <select className={`${INPUT_BASE_CLASSES} ${className}`} {...props}>
      {children}
    </select>
  );
}
