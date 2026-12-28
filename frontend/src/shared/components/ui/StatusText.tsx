interface StatusTextProps {
  status: string;
  prefix?: string;
  className?: string;
}

const statusColorMap: Record<string, string> = {
  CONNECTED: 'text-[var(--status-connected)]',
  DISCONNECTED: 'text-[var(--status-disconnected)]',
  RUNNING: 'text-[var(--status-running)]',
  STOPPED: 'text-[var(--status-stopped)]',
  STARTING: 'text-[var(--status-pending)]',
  STOPPING: 'text-[var(--status-pending)]',
  ERROR: 'text-[var(--status-error)]',
};

function formatStatusLabel(status: string): string {
  if (!status) return 'Unknown';
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

export function StatusText({ status, prefix, className = '' }: StatusTextProps) {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  const colorClass = statusColorMap[normalized] ?? 'text-[var(--status-stopped)]';
  const label = formatStatusLabel(normalized);

  return (
    <span className={`text-xs font-medium ${colorClass} ${className}`}>
      {prefix ? `${prefix}: ${label}` : label}
    </span>
  );
}
