import { ReactNode } from 'react';

interface FormSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <div className="bg-ems-panel border border-ems-border rounded p-4 space-y-4">
      <div className="border-b border-ems-border pb-2">
        <h2 className="text-sm font-semibold text-ems-text">{title}</h2>
        {description && <p className="text-xs text-ems-muted mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
}
