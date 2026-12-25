interface QualityBadgeProps {
  quality: string;
}

export function QualityBadge({ quality }: QualityBadgeProps) {
  const q = quality.toUpperCase();
  const cls =
    q === 'GOOD'
      ? 'bg-green-50 text-ems-success'
      : q === 'UNCERTAIN' || q === 'STALE'
      ? 'bg-yellow-50 text-ems-warning'
      : 'bg-red-50 text-ems-danger';

  return <span className={`px-2 py-0.5 text-xs font-medium rounded ${cls}`}>{quality}</span>;
}
