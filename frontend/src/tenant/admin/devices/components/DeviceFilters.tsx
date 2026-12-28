interface DeviceFiltersProps {
  showSearch: boolean;
  showFilters: boolean;
  search: string;
  connectionFilter: string;
  acquisitionFilter: string;
  onSearchChange: (value: string) => void;
  onConnectionChange: (value: string) => void;
  onAcquisitionChange: (value: string) => void;
  onReset: () => void;
}

export function DeviceFilters({
  showSearch,
  showFilters,
  search,
  connectionFilter,
  acquisitionFilter,
  onSearchChange,
  onConnectionChange,
  onAcquisitionChange,
  onReset,
}: DeviceFiltersProps) {
  if (!showSearch && !showFilters) return null;

  const hasFilters = Boolean(search || connectionFilter || acquisitionFilter);

  return (
    <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 py-3 border-b border-ems-border">
      {showSearch && (
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search devices by name or code..."
          autoFocus
          className="flex-1 min-w-[200px] px-3 py-1.5 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
        />
      )}
      {showFilters && (
        <>
          <select
            value={connectionFilter}
            onChange={(e) => onConnectionChange(e.target.value)}
            className="px-3 py-1.5 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
            aria-label="Filter by connection status"
          >
            <option value="">All Connection</option>
            <option value="CONNECTED">Connected</option>
            <option value="DISCONNECTED">Disconnected</option>
          </select>
          <select
            value={acquisitionFilter}
            onChange={(e) => onAcquisitionChange(e.target.value)}
            className="px-3 py-1.5 text-sm bg-ems-surface border border-ems-border rounded-md focus:outline-none focus:border-ems-primary"
            aria-label="Filter by acquisition status"
          >
            <option value="">All Acquisition</option>
            <option value="RUNNING">Running</option>
            <option value="STOPPED">Stopped</option>
          </select>
        </>
      )}
      {hasFilters && (
        <button
          type="button"
          onClick={onReset}
          className="px-3 py-1.5 text-xs font-medium text-ems-muted hover:text-ems-text border border-ems-border rounded-md hover:bg-ems-bg transition-colors"
        >
          Reset
        </button>
      )}
    </div>
  );
}
