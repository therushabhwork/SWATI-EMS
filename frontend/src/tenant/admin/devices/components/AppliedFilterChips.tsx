import { X } from 'lucide-react';
import { DeviceFilterState, FilterOptionsPayload } from './AdvancedFiltersPopup';

interface AppliedFilterChipsProps {
  applied: DeviceFilterState;
  options: FilterOptionsPayload | null;
  onRemoveValue: (key: keyof DeviceFilterState, value: string) => void;
  onClearAll: () => void;
}

export function AppliedFilterChips({
  applied,
  options,
  onRemoveValue,
  onClearAll,
}: AppliedFilterChipsProps) {
  const chips: { key: keyof DeviceFilterState; value: string; label: string }[] = [];

  const mfgMap = new Map((options?.manufacturers ?? []).map((m) => [m.id, m.name]));
  const mdlMap = new Map((options?.device_models ?? []).map((m) => [m.id, m.name]));

  applied.manufacturerIds.forEach((v) =>
    chips.push({ key: 'manufacturerIds', value: v, label: mfgMap.get(v) || v })
  );
  applied.deviceModelIds.forEach((v) =>
    chips.push({ key: 'deviceModelIds', value: v, label: mdlMap.get(v) || v })
  );
  applied.meterProfiles.forEach((v) => chips.push({ key: 'meterProfiles', value: v, label: v }));
  applied.deviceStatuses.forEach((v) => chips.push({ key: 'deviceStatuses', value: v, label: v }));
  applied.acquisitionEnabled.forEach((v) =>
    chips.push({
      key: 'acquisitionEnabled',
      value: v,
      label: v === 'true' ? 'Enabled' : 'Disabled',
    })
  );
  applied.pollingIntervals.forEach((v) =>
    chips.push({ key: 'pollingIntervals', value: v, label: `${v} seconds` })
  );
  applied.slaveIds.forEach((v) =>
    chips.push({ key: 'slaveIds', value: v, label: `Slave ID: ${v}` })
  );
  applied.freshness.forEach((v) => chips.push({ key: 'freshness', value: v, label: v }));

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <span className="text-xs font-medium text-ems-muted">Active Filters:</span>
      {chips.map((c) => (
        <span
          key={`${c.key}-${c.value}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-ems-primary-light text-ems-primary border border-ems-primary/30"
        >
          <span>{c.label}</span>
          <button
            type="button"
            onClick={() => onRemoveValue(c.key, c.value)}
            aria-label={`Remove ${c.label}`}
            className="hover:text-ems-text"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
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
