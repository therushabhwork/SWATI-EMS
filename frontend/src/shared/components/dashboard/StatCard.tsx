import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
}

export function StatCard({ title, value, subtitle, icon: Icon }: StatCardProps) {
  return (
    <div className="p-4 rounded-md border border-ems-border flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-xs font-medium text-ems-muted capitalize tracking-wide">{title}</div>
        <div className="text-2xl font-bold text-ems-text mt-1">{value}</div>
        {subtitle && <div className="text-xs text-ems-muted mt-1">{subtitle}</div>}
      </div>
      {Icon && (
        <div className="p-2 rounded-md bg-ems-primary-light text-ems-primary shrink-0">
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
