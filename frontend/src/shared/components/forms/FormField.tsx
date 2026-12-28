import { ReactNode } from 'react';

interface FormFieldProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}

export function FormField({ label, error, hint, required, children }: FormFieldProps) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-ems-text">
        {label}
        {required && <span className="text-[var(--status-disconnected)] ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-ems-muted">{hint}</p>}
      {error && <p className="text-[11px] text-[var(--status-disconnected)]">{error}</p>}
    </div>
  );
}
