type BadgeVariant = 'success' | 'warning' | 'danger' | 'primary' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-emerald-50 text-ems-success border-emerald-200',
  warning: 'bg-amber-50 text-ems-warning border-amber-200',
  danger: 'bg-red-50 text-ems-danger border-red-200',
  primary: 'bg-ems-primary-light text-ems-primary border-ems-primary/30',
  neutral: 'bg-ems-bg text-ems-muted border-ems-border',
};

export function Badge({ label, variant = 'neutral' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${variantClasses[variant]}`}
    >
      {label}
    </span>
  );
}
