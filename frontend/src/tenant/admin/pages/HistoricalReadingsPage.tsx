import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { AdvancedFiltersDrawer } from '../../../shared/components/readings/AdvancedFiltersDrawer';
import { AppliedFilterChips } from '../../../shared/components/readings/AppliedFilterChips';
import { Pagination } from '../../../shared/components/tables/Pagination';
import { useReadingFilters } from '../../../shared/hooks/useReadingFilters';
import { apiClient } from '../../../shared/services/apiClient';
import { HistoricalReadingCard } from '../readings/components/HistoricalReadingCard';
import { HistoricalReadingTimeline } from '../readings/components/HistoricalReadingTimeline';
import { HistoricalReadingViewSwitcher } from '../readings/components/HistoricalReadingViewSwitcher';
import {
  HistoricalReadingItem,
  ReadingViewMode,
} from '../readings/types/historicalReadings.types';

const PAGE_SIZE = 10;

export function HistoricalReadingsPage({ apiPrefix = '/tenant/admin' }: { apiPrefix?: string } = {}) {
  const [readings, setReadings] = useState<HistoricalReadingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<ReadingViewMode>('cards');
  const [page, setPage] = useState(1);
  const [filterOptions, setFilterOptions] = useState({
    meters: [],
    parameters: [],
    units: [],
    qualities: [],
  });
  const {
    applied,
    draft,
    setDraft,
    drawerOpen,
    openDrawer,
    closeDrawer,
    applyDraft,
    clearAll,
    removeFilter,
    activeCount,
    toQueryParams,
  } = useReadingFilters();

  const loadReadings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<HistoricalReadingItem[]>(`${apiPrefix}/readings`, {
        params: toQueryParams(applied),
      });
      setReadings(res.data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load historical readings');
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, applied, toQueryParams]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  useEffect(() => {
    apiClient
      .get(`${apiPrefix}/readings/filter-options`)
      .then((res) => setFilterOptions(res.data))
      .catch(() => {});
  }, [apiPrefix]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [site] = useState('');
  const [meter] = useState('');
  const [quality] = useState('');
  const [startDate] = useState('');
  const [endDate] = useState('');

  const { siteOptions, meterOptions, qualityOptions } = useMemo(() => {
    const sites = new Set<string>();
    const meters = new Set<string>();
    const qualities = new Set<string>();
    for (const r of readings) {
      if (r.site) sites.add(r.site);
      if (r.meter_name) meters.add(r.meter_name);
      if (r.quality) qualities.add(r.quality);
    }
    return {
      siteOptions: Array.from(sites),
      meterOptions: Array.from(meters),
      qualityOptions: Array.from(qualities),
    };
  }, [readings]);

  const filteredReadings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return readings.filter((r) => {
      const matchSearch =
        !q ||
        (r.meter_name || '').toLowerCase().includes(q) ||
        (r.meter_code || '').toLowerCase().includes(q) ||
        r.parameter_code.toLowerCase().includes(q);
      const matchSite = !site || r.site === site;
      const matchMeter = !meter || r.meter_name === meter;
      const matchQuality = !quality || r.quality === quality;
      const dateStr = (r.measured_at || '').slice(0, 10);
      const matchStart = !startDate || dateStr >= startDate;
      const matchEnd = !endDate || dateStr <= endDate;
      return matchSearch && matchSite && matchMeter && matchQuality && matchStart && matchEnd;
    });
  }, [readings, search, site, meter, quality, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filteredReadings.length / PAGE_SIZE));
  const paginatedReadings = filteredReadings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const exportCsv = () => {
    const header = 'id,device_id,meter_name,parameter_code,value,unit,quality,measured_at\n';
    const body = filteredReadings
      .map(
        (r) =>
          `${r.id},${r.device_id},${r.meter_name ?? ''},${r.parameter_code},${r.value},${r.unit ?? ''},${r.quality ?? ''},${r.measured_at}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ems_readings.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    clearAll();
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Historical Readings"
        description="View and analyze historical meter measurements"
        actions={
          <div className="flex items-center gap-2">
            {searchOpen ? (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-ems-surface border border-ems-border rounded-full">
                <Search className="w-3.5 h-3.5 text-ems-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search..."
                  autoFocus
                  className="w-32 sm:w-44 text-xs bg-transparent outline-none text-ems-text"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search readings"
                className="p-2 bg-ems-surface border border-ems-border rounded-md text-ems-text hover:bg-ems-bg transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-ems-surface border border-ems-border rounded-md text-ems-text hover:bg-ems-bg transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters{activeCount > 0 ? ` (${activeCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="px-3.5 py-2 text-xs font-medium bg-ems-surface border border-ems-border rounded-md hover:bg-ems-bg transition-colors"
            >
              Export CSV
            </button>
          </div>
        }
      />

      <AppliedFilterChips filters={applied} onRemove={removeFilter} onClearAll={clearAll} />

      <AdvancedFiltersDrawer
        open={drawerOpen}
        draft={draft}
        options={filterOptions}
        onChange={(next) => {
          setDraft(next);
          setPage(1);
        }}
        onApply={() => {
          applyDraft();
          setPage(1);
        }}
        onClear={() => {
          clearAll();
          setPage(1);
        }}
        onClose={closeDrawer}
      />

      <div className="flex items-center justify-between pt-1">
        <h2 className="text-sm font-semibold text-ems-text">Historical Records</h2>
        <HistoricalReadingViewSwitcher view={view} onChange={setView} />
      </div>

      {error && (
        <div className="p-3 text-xs bg-red-50 border border-ems-danger/30 text-[var(--status-disconnected)] rounded-md flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={loadReadings} className="underline font-medium">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 rounded-lg border border-ems-border animate-pulse bg-ems-bg/40"
            />
          ))}
        </div>
      ) : paginatedReadings.length === 0 ? (
        <div className="py-12 text-center text-sm text-ems-muted border border-dashed border-ems-border rounded-lg">
          <div className="font-medium text-ems-text">No Historical Readings Found</div>
          <p className="text-xs mt-1">
            There are no historical measurements available for the selected filters.
          </p>
        </div>
      ) : view === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paginatedReadings.map((r) => (
            <HistoricalReadingCard key={`${r.id}-${r.measured_at}`} reading={r} />
          ))}
        </div>
      ) : (
        <HistoricalReadingTimeline readings={paginatedReadings} />
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
