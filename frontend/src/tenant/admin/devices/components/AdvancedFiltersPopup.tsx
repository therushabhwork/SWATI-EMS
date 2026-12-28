import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SearchableMultiSelect } from '../../../../shared/components/forms/SearchableMultiSelect';

export interface DeviceFilterState {
  manufacturerIds: string[];
  deviceModelIds: string[];
  meterProfiles: string[];
  deviceStatuses: string[];
  acquisitionEnabled: string[];
  pollingIntervals: string[];
  slaveIds: string[];
  freshness: string[];
}

export const emptyAdvancedFilters = (): DeviceFilterState => ({
  manufacturerIds: [],
  deviceModelIds: [],
  meterProfiles: [],
  deviceStatuses: [],
  acquisitionEnabled: [],
  pollingIntervals: [],
  slaveIds: [],
  freshness: [],
});

export interface FilterOptionsPayload {
  manufacturers: { id: string; name: string }[];
  device_models: { id: string; name: string; manufacturer_id: string }[];
  meter_profiles: { value: string; label: string }[];
  device_statuses: { value: string; label: string }[];
  acquisition_enabled: { value: string; label: string }[];
  polling_intervals: { value: string; label: string }[];
  slave_ids: { value: string; label: string }[];
  freshness: { value: string; label: string }[];
}

interface AdvancedFiltersPopupProps {
  open: boolean;
  applied: DeviceFilterState;
  options: FilterOptionsPayload | null;
  onClose: () => void;
  onApply: (next: DeviceFilterState) => void;
}

export function AdvancedFiltersPopup({
  open,
  applied,
  options,
  onClose,
  onApply,
}: AdvancedFiltersPopupProps) {
  const [draft, setDraft] = useState<DeviceFilterState>(applied);
  const [snapshot, setSnapshot] = useState<DeviceFilterState>(applied);

  useEffect(() => {
    if (open) {
      setDraft(applied);
      setSnapshot(applied);
    }
  }, [open]);

  if (!open) return null;

  const updateDraft = (updater: (prev: DeviceFilterState) => DeviceFilterState) => {
    setDraft((prev) => {
      const next = updater(prev);
      onApply(next);
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/30 p-0 sm:p-4">
      <div className="w-full sm:max-w-[720px] max-h-[85vh] sm:max-h-[580px] bg-ems-surface border border-ems-border rounded-t-xl sm:rounded-[10px] shadow-md flex flex-col">
        {/* Header */}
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

        {/* Body (Fixed 2-column on tablet/desktop, 1-column on mobile) */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SearchableMultiSelect
            label="Manufacturer"
            selectedValues={draft.manufacturerIds}
            options={(options?.manufacturers ?? []).map((m) => ({ value: m.id, label: m.name }))}
            onChange={(vals) => updateDraft((p) => ({ ...p, manufacturerIds: vals }))}
          />
          <SearchableMultiSelect
            label="Device Model"
            selectedValues={draft.deviceModelIds}
            options={(options?.device_models ?? []).map((m) => ({ value: m.id, label: m.name }))}
            onChange={(vals) => updateDraft((p) => ({ ...p, deviceModelIds: vals }))}
          />
          <SearchableMultiSelect
            label="Meter Profile"
            selectedValues={draft.meterProfiles}
            options={options?.meter_profiles ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, meterProfiles: vals }))}
          />
          <SearchableMultiSelect
            label="Device Status"
            selectedValues={draft.deviceStatuses}
            options={options?.device_statuses ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, deviceStatuses: vals }))}
          />
          <SearchableMultiSelect
            label="Acquisition Enabled"
            selectedValues={draft.acquisitionEnabled}
            options={options?.acquisition_enabled ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, acquisitionEnabled: vals }))}
          />
          <SearchableMultiSelect
            label="Polling Interval"
            selectedValues={draft.pollingIntervals}
            options={options?.polling_intervals ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, pollingIntervals: vals }))}
          />
          <SearchableMultiSelect
            label="Slave ID"
            selectedValues={draft.slaveIds}
            options={options?.slave_ids ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, slaveIds: vals }))}
          />
          <SearchableMultiSelect
            label="Reading Freshness"
            selectedValues={draft.freshness}
            options={options?.freshness ?? []}
            onChange={(vals) => updateDraft((p) => ({ ...p, freshness: vals }))}
          />
        </div>

        {/* Fixed Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-ems-border shrink-0">
          <button
            type="button"
            onClick={() => updateDraft(() => emptyAdvancedFilters())}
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
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="px-4 py-1.5 text-xs font-medium bg-ems-primary hover:bg-ems-primary-hover text-white rounded-md"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
