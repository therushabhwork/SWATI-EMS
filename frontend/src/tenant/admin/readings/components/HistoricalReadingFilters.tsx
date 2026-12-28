import { SearchableSelect } from '../../../../shared/components/forms/SearchableSelect';

interface HistoricalReadingFiltersProps {
  search: string;
  site: string;
  meter: string;
  quality: string;
  startDate: string;
  endDate: string;
  siteOptions: string[];
  meterOptions: string[];
  qualityOptions: string[];
  onSearchChange: (val: string) => void;
  onSiteChange: (val: string) => void;
  onMeterChange: (val: string) => void;
  onQualityChange: (val: string) => void;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  onReset: () => void;
}

export function HistoricalReadingFilters({
  search,
  site,
  meter,
  quality,
  startDate,
  endDate,
  siteOptions,
  meterOptions,
  qualityOptions,
  onSearchChange,
  onSiteChange,
  onMeterChange,
  onQualityChange,
  onStartDateChange,
  onEndDateChange,
  onReset,
}: HistoricalReadingFiltersProps) {
  const hasFilters = Boolean(search || site || meter || quality || startDate || endDate);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 py-4 border-b border-ems-border">
      <input
        type="text"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search meter or parameter..."
        className="px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
      />
      <SearchableSelect
        value={site}
        placeholder="All Sites"
        options={[{ value: '', label: 'All Sites' }, ...siteOptions.map((s) => ({ value: s, label: s }))]}
        onChange={onSiteChange}
        ariaLabel="Filter by site"
      />
      <SearchableSelect
        value={meter}
        placeholder="All Meters"
        options={[{ value: '', label: 'All Meters' }, ...meterOptions.map((m) => ({ value: m, label: m }))]}
        onChange={onMeterChange}
        ariaLabel="Filter by meter"
      />
      <input
        type="date"
        value={startDate}
        onChange={(e) => onStartDateChange(e.target.value)}
        aria-label="Start date"
        className="px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
      />
      <input
        type="date"
        value={endDate}
        onChange={(e) => onEndDateChange(e.target.value)}
        aria-label="End date"
        className="px-3 py-2 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
      />
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <SearchableSelect
            value={quality}
            placeholder="All Quality"
            options={[
              { value: '', label: 'All Quality' },
              ...qualityOptions.map((q) => ({ value: q, label: q })),
            ]}
            onChange={onQualityChange}
            ariaLabel="Filter by quality"
          />
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={onReset}
            className="px-2.5 py-2 text-xs font-medium text-ems-muted hover:text-ems-text border border-ems-border rounded-md hover:bg-ems-bg shrink-0"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
