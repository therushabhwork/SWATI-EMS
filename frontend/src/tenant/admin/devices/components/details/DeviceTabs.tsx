export type DeviceTabKey =
  | 'overview'
  | 'acquisition'
  | 'measurements'
  | 'registers'
  | 'gateway'
  | 'activity';

const TABS: { key: DeviceTabKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'acquisition', label: 'Acquisition' },
  { key: 'measurements', label: 'Measurements' },
  { key: 'registers', label: 'Registers' },
  { key: 'gateway', label: 'Gateway' },
  { key: 'activity', label: 'Activity' },
];

interface DeviceTabsProps {
  activeTab: DeviceTabKey;
  onChange: (tab: DeviceTabKey) => void;
}

export function DeviceTabs({ activeTab, onChange }: DeviceTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Device details sections"
      className="flex items-center gap-1 overflow-x-auto border-b border-ems-border"
    >
      {TABS.map((t) => {
        const active = activeTab === t.key;
        return (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className={`px-3.5 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              active
                ? 'border-ems-primary text-ems-primary'
                : 'border-transparent text-ems-muted hover:text-ems-text'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
