import { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { Pagination } from '../../../shared/components/tables/Pagination';
import { apiClient } from '../../../shared/services/apiClient';
import { HistoricalReadingCard } from '../readings/components/HistoricalReadingCard';
import { HistoricalReadingFilters } from '../readings/components/HistoricalReadingFilters';
import { HistoricalReadingTimeline } from '../readings/components/HistoricalReadingTimeline';
import { HistoricalReadingViewSwitcher } from '../readings/components/HistoricalReadingViewSwitcher';
import {
  HistoricalReadingItem,
  ReadingViewMode,
} from '../readings/types/historicalReadings.types';

const PAGE_SIZE = 10;

export function HistoricalReadingsPage() {
  const [readings, setReadings] = useState<HistoricalReadingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<ReadingViewMode>('cards');

  const [search, setSearch] = useState('');
  const [site, setSite] = useState('');
  const [meter, setMeter] = useState('');
  const [quality, setQuality] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<HistoricalReadingItem[]>('/tenant/admin/readings?limit=100');
      setReadings(res.data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load historical readings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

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
    setSearch('');
    setSite('');
    setMeter('');
    setQuality('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Historical Readings"
        description="View and analyze historical meter measurements"
        actions={
          <button
            type="button"
            onClick={exportCsv}
            className="px-3.5 py-2 text-xs font-medium bg-ems-surface border border-ems-border rounded-md hover:bg-ems-bg transition-colors"
          >
            Export CSV
          </button>
        }
      />

      <HistoricalReadingFilters
        search={search}
        site={site}
        meter={meter}
        quality={quality}
        startDate={startDate}
        endDate={endDate}
        siteOptions={siteOptions}
        meterOptions={meterOptions}
        qualityOptions={qualityOptions}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        onSiteChange={(v) => {
          setSite(v);
          setPage(1);
        }}
        onMeterChange={(v) => {
          setMeter(v);
          setPage(1);
        }}
        onQualityChange={(v) => {
          setQuality(v);
          setPage(1);
        }}
        onStartDateChange={(v) => {
          setStartDate(v);
          setPage(1);
        }}
        onEndDateChange={(v) => {
          setEndDate(v);
          setPage(1);
        }}
        onReset={resetFilters}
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
