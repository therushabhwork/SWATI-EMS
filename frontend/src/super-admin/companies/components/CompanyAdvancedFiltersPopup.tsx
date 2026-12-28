import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SearchableMultiSelect } from '../../../shared/components/forms/SearchableMultiSelect';

export interface CompanyFilterState {
  statuses: string[];
  codes: string[];
  names: string[];
  startDate: string;
  endDate: string;
}

export const emptyCompanyFilters = (): CompanyFilterState => ({
  statuses: [],
  codes: [],
  names: [],
  startDate: '',
  endDate: '',
});

export interface CompanyFilterOptions {
  statuses: { value: string; label: string }[];
  codes: { value: string; label: string }[];
  names: { value: string; label: string }[];
}

interface CompanyAdvancedFiltersPopupProps {
  open: boolean;
  applied: CompanyFilterState;
  options: CompanyFilterOptions | null;
  onClose: () => void;
  onApply: (next: CompanyFilterState) => void;
}

export function CompanyAdvancedFiltersPopup({
  open,
  applied,
  options,
  onClose,
  onApply,
}: CompanyAdvancedFiltersPopupProps) {
  const [draft, setDraft] = useState<CompanyFilterState>(applied);
  const [snapshot, setSnapshot] = useState<CompanyFilterState>(applied);

  useEffect(() => {
    if (open) {
      setDraft(applied);
      setSnapshot(applied);
    }
  }, [open]);

  if (!open) return null;

  const updateDraft = (updater: (prev: CompanyFilterState) => CompanyFilterState) => {
    setDraft((prev) => {
      const next = updater(prev);
      onApply(next);
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/30 p-0 sm:p-4">
      <div className="w-full sm:max-w-[680px] max-h-[85vh] sm:max-h-[540px] bg-ems-surface border border-ems-border rounded-t-xl sm:rounded-[10px] shadow-md flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-ems-border shrink-0">
          <h2 className="text-sm font-semibold text-ems-text">Advanced Filters</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close advanced filters"
            className="p-1 rounded-md text-ems-muted hover:text-ems-text hover:bg-ems-bg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SearchableMultiSelect
            label="Company Status"
            selectedValues={draft.statuses}
            options={options?.statuses ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, statuses: vals }))}
          />
          <SearchableMultiSelect
            label="Company Code"
            selectedValues={draft.codes}
            options={options?.codes ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, codes: vals }))}
          />
          <SearchableMultiSelect
            label="Company Name"
            selectedValues={draft.names}
            options={options?.names ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, names: vals }))}
          />
          <div className="space-y-1">
            <div className="text-xs font-medium text-ems-text">Created Date</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={draft.startDate}
                onChange={(e) => updateDraft((p) => ({ ...p, startDate: e.target.value }))}
                aria-label="From date"
                className="px-2.5 py-1.5 text-xs bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
              />
              <input
                type="date"
                value={draft.endDate}
                onChange={(e) => updateDraft((p) => ({ ...p, endDate: e.target.value }))}
                aria-label="To date"
                className="px-2.5 py-1.5 text-xs bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-ems-border shrink-0">
          <button
            type="button"
            onClick={() => updateDraft(() => emptyCompanyFilters())}
            className="px-3 py-1.5 text-xs font-medium text-ems-muted hover:text-ems-text border border-ems-border rounded-md hover:bg-ems-bg"
          >
            Reset All
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(snapshot);
              onClose();
            }}
            className="px-3 py-1.5 text-xs font-medium border border-ems-border rounded-md hover:bg-ems-bg"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
