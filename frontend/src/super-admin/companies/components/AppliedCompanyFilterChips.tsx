import { X } from 'lucide-react';
import { CompanyFilterState } from './CompanyAdvancedFiltersPopup';

interface AppliedCompanyFilterChipsProps {
  applied: CompanyFilterState;
  onRemove: (key: 'statuses' | 'codes' | 'names', value: string) => void;
  onClearDate: () => void;
  onClearAll: () => void;
}

export function AppliedCompanyFilterChips({
  applied,
  onRemove,
  onClearDate,
  onClearAll,
}: AppliedCompanyFilterChipsProps) {
  const chips: { key: 'statuses' | 'codes' | 'names'; value: string }[] = [
    ...applied.statuses.map((value) => ({ key: 'statuses' as const, value })),
    ...applied.codes.map((value) => ({ key: 'codes' as const, value })),
    ...applied.names.map((value) => ({ key: 'names' as const, value })),
  ];

  const hasDate = Boolean(applied.startDate || applied.endDate);
  if (chips.length === 0 && !hasDate) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <span className="text-xs font-medium text-ems-muted">Active Filters:</span>
      {chips.map((c) => (
        <span
          key={`${c.key}-${c.value}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-ems-primary-light text-ems-primary border border-ems-primary/30"
        >
          <span>{c.value}</span>
          <button
            type="button"
            onClick={() => onRemove(c.key, c.value)}
            aria-label={`Remove ${c.value}`}
            className="hover:text-ems-text"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      {hasDate && (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-ems-primary-light text-ems-primary border border-ems-primary/30">
          <span>
            Created: {applied.startDate || '…'} – {applied.endDate || '…'}
          </span>
          <button
            type="button"
            onClick={onClearDate}
            aria-label="Remove date filter"
            className="hover:text-ems-text"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      )}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-medium text-ems-muted hover:text-ems-text underline ml-1"
      >
        Clear All
      </button>
    </div>
  );
}
