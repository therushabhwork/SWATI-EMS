export interface KpiCardProps {
  title: string;
  value: string | number;
  description: string;
  trendPercent?: number | null;
}

export function KpiCard({ title, value, description, trendPercent }: KpiCardProps) {
  const hasTrend = trendPercent !== undefined && trendPercent !== null && !Number.isNaN(trendPercent);
  const isPositive = (trendPercent ?? 0) >= 0;

  return (
    <div className="bg-ems-surface border border-ems-border rounded-xl p-5 min-h-[168px] flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-ems-text truncate">{title}</span>
        {hasTrend && (
          <span
            className={`text-xs font-medium shrink-0 ${
              isPositive ? 'text-[var(--status-connected)]' : 'text-[var(--status-disconnected)]'
            }`}
          >
            {isPositive ? '↗' : '↘'} {isPositive ? '+' : '-'}
            {Math.abs(trendPercent!).toFixed(1)}%
          </span>
        )}
      </div>

      <div className="mt-auto pt-6 space-y-1.5">
        <div className="text-[28px] leading-tight font-semibold text-ems-text">{value}</div>
        <div className="text-xs text-ems-muted leading-relaxed">{description}</div>
      </div>
    </div>
  );
}
