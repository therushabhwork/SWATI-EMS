import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { Pagination } from '../../../shared/components/tables/Pagination';
import { useAdaptivePolling } from '../../../shared/hooks/useAdaptivePolling';
import { apiClient } from '../../../shared/services/apiClient';
import { DeviceCard } from '../../admin/devices/components/DeviceCard';
import { DeviceFilters } from '../../admin/devices/components/DeviceFilters';
import { DeviceActionType, DeviceItem } from '../../admin/devices/types/device.types';

const PAGE_SIZE = 9;

export function UserDevicesPage() {
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedDeviceId, setExpandedDeviceId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [connectionFilter, setConnectionFilter] = useState('');
  const [acquisitionFilter, setAcquisitionFilter] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const loadDevices = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const res = await apiClient.get<DeviceItem[]>('/tenant/user/devices');
      setDevices(res.data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load devices');
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  const refreshMs = useMemo(() => {
    if (devices.length === 0) return 10000;
    const running = devices.filter((d) => d.acquisition_status === 'RUNNING');
    const pool = running.length > 0 ? running : devices;
    const minSec = Math.min(...pool.map((d) => d.polling_interval_sec || 10));
    return Math.max(1000, minSec * 1000);
  }, [devices]);

  useEffect(() => {
    loadDevices(true);
  }, [loadDevices]);

  useAdaptivePolling(() => {
    loadDevices(false);
  }, refreshMs);

  const handleToggleExpand = (id: string) => {
    setExpandedDeviceId((prev) => (prev === id ? null : id));
  };

  const handleAction = async (_id: string, _action: DeviceActionType) => {
    // Device lifecycle actions are admin-only
  };

  const filteredDevices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      const matchesSearch =
        !q || d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q);
      const matchesConn = !connectionFilter || d.connection_status === connectionFilter;
      const matchesAcq = !acquisitionFilter || d.acquisition_status === acquisitionFilter;
      return matchesSearch && matchesConn && matchesAcq;
    });
  }, [devices, search, connectionFilter, acquisitionFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredDevices.length / PAGE_SIZE));
  const paginatedDevices = filteredDevices.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setSearch('');
    setConnectionFilter('');
    setAcquisitionFilter('');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Devices"
        description="Monitor and manage your connected energy meters."
        actions={
          <div className="flex items-center gap-2">
            {showSearch ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-ems-primary bg-ems-surface w-48 sm:w-64">
                <Search className="w-4 h-4 text-ems-muted shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search devices..."
                  autoFocus
                  className="w-full text-sm bg-transparent text-ems-text focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setShowSearch(false);
                    setPage(1);
                  }}
                  aria-label="Close search"
                  className="text-ems-muted hover:text-ems-text shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSearch(true)}
                aria-label="Open search"
                title="Search devices"
                className={`p-2 rounded-full border transition-colors ${
                  search
                    ? 'border-ems-primary text-ems-primary bg-ems-primary-light'
                    : 'border-ems-border text-ems-muted hover:text-ems-text hover:bg-ems-bg'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md border transition-colors ${
                showFilters || connectionFilter || acquisitionFilter
                  ? 'border-ems-primary text-ems-primary bg-ems-primary-light'
                  : 'border-ems-border text-ems-text hover:bg-ems-bg'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>
            <Link
              to="/cu/devices/create"
              className="px-3.5 py-2 bg-ems-primary hover:bg-ems-primary-hover text-white text-sm font-medium rounded-md transition-colors"
            >
              + Add Device
            </Link>
          </div>
        }
      />

      <DeviceFilters
        showSearch={false}
        showFilters={showFilters}
        search={search}
        connectionFilter={connectionFilter}
        acquisitionFilter={acquisitionFilter}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onConnectionChange={(val) => {
          setConnectionFilter(val);
          setPage(1);
        }}
        onAcquisitionChange={(val) => {
          setAcquisitionFilter(val);
          setPage(1);
        }}
        onReset={resetFilters}
      />

      {error && (
        <div className="p-3 text-xs bg-red-50 border border-ems-danger/30 text-[var(--status-disconnected)] rounded-md flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadDevices(true)}
            className="underline font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 rounded-lg border border-ems-border animate-pulse bg-ems-bg/40"
            />
          ))}
        </div>
      ) : paginatedDevices.length === 0 ? (
        <div className="py-12 text-center text-sm text-ems-muted border border-dashed border-ems-border rounded-lg">
          {devices.length === 0
            ? 'No devices found. Add a device to start monitoring your energy meters.'
            : 'No matching devices found. Try changing your search or filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginatedDevices.map((d) => (
            <DeviceCard
              key={d.id}
              device={d}
              isExpanded={expandedDeviceId === d.id}
              isSelected={false}
              actionLoading={null}
              onToggleExpand={handleToggleExpand}
              onToggleSelect={() => {}}
              onAction={handleAction}
            />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
