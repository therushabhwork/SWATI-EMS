interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const s = status.toUpperCase();
  const cls =
    s === 'CONNECTED' || s === 'RUNNING' || s === 'ACTIVE'
      ? 'bg-green-50 text-ems-success border-green-200'
      : s === 'DISCONNECTED' || s === 'FAILED' || s === 'INACTIVE'
      ? 'bg-red-50 text-ems-danger border-red-200'
      : s === 'RECONNECTING'
      ? 'bg-yellow-50 text-ems-warning border-yellow-200'
      : 'bg-gray-100 text-ems-muted border-gray-200';

  return <span className={`px-2 py-0.5 text-xs font-medium rounded border ${cls}`}>{status}</span>;
}
