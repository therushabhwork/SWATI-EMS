import { useCallback, useState } from 'react';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { useAdaptivePolling } from '../../shared/hooks/useAdaptivePolling';
import { apiClient } from '../../shared/services/apiClient';

interface TenantQueueRow {
  tenant_id: string;
  tenant_name: string;
  pending_count: number;
  oldest_pending_at: string | null;
  status: string;
}

interface IngestionMetrics {
  overall_status: string;
  pending_readings: number;
  total_synced: number;
  failed_attempts: number;
  sqlite_storage_bytes: number;
  max_pending_readings: number;
  max_db_bytes: number;
  oldest_pending_at: string | null;
  postgres_connected: boolean;
  sqlite_wal_active: boolean;
  tenants: TenantQueueRow[];
}

function statusColor(status: string): string {
  if (status === 'Healthy' || status === 'Connected' || status === 'Active') return 'text-emerald-600 font-semibold';
  if (status === 'Backlogged') return 'text-amber-600 font-semibold';
  return 'text-red-600 font-semibold';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function IngestionMonitoringPage() {
  const [data, setData] = useState<IngestionMetrics | null>(null);
  const [error, setError] = useState('');

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await apiClient.get<IngestionMetrics>('/super-admin/ingestion-monitoring');
      setData(res.data);
      setError('');
    } catch {
      setError('Unable to Load Sync Information');
    }
  }, []);

  useAdaptivePolling(fetchMetrics, 5000);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Data Sync Monitoring"
        description="Reading Sync Status"
      />

      <div className="bg-ems-surface border border-ems-border rounded-md p-5 space-y-6">
        {error && <div className="text-xs text-red-600">{error}</div>}

        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-ems-border">
          <div className="text-sm text-ems-muted">
            Overall System Status:{' '}
            <span className={statusColor(data?.overall_status || 'Healthy')}>
              {data?.overall_status || 'Loading Status'}
            </span>
          </div>
          <div className="text-xs text-ems-muted flex flex-wrap gap-4">
            <span>
              Database Connection:{' '}
              <span className={statusColor(data?.postgres_connected ? 'Connected' : 'Disconnected')}>
                {data?.postgres_connected ? 'Connected' : 'Database Disconnected'}
              </span>
            </span>
            <span>
              Local Storage Status:{' '}
              <span className={statusColor(data?.sqlite_wal_active ? 'Active' : 'Inactive')}>
                {data?.sqlite_wal_active ? 'Active' : 'Local Storage Inactive'}
              </span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-4 border-b border-ems-border">
          <div>
            <div className="text-xs text-ems-muted">Pending Readings</div>
            <div className="text-lg font-semibold text-ems-text">
              {(data?.pending_readings ?? 0).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Synced Readings</div>
            <div className="text-lg font-semibold text-ems-text">
              {(data?.total_synced ?? 0).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Failed Sync Attempts</div>
            <div className="text-lg font-semibold text-ems-text">
              {(data?.failed_attempts ?? 0).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-ems-muted">Local Storage Used</div>
            <div className="text-lg font-semibold text-ems-text">
              {formatBytes(data?.sqlite_storage_bytes ?? 0)}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-semibold capitalize tracking-wide text-ems-muted">
            Company-wise Sync Monitoring
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-ems-border text-xs text-ems-muted">
                  <th className="py-2 pr-4 font-medium">Company Name</th>
                  <th className="py-2 pr-4 font-medium">Pending Readings</th>
                  <th className="py-2 pr-4 font-medium">Oldest Pending Reading</th>
                  <th className="py-2 font-medium">Sync Status</th>
                </tr>
              </thead>
              <tbody>
                {!data || data.tenants.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-xs text-ems-muted">
                      No Pending Readings
                    </td>
                  </tr>
                ) : (
                  data.tenants.map((t) => (
                    <tr key={t.tenant_id} className="border-b border-ems-border/60 last:border-0">
                      <td className="py-2 pr-4 font-medium text-ems-text">{t.tenant_name}</td>
                      <td className="py-2 pr-4 text-ems-text">{t.pending_count.toLocaleString()}</td>
                      <td className="py-2 pr-4 text-xs text-ems-muted">
                        {t.oldest_pending_at ? new Date(t.oldest_pending_at).toLocaleString() : '—'}
                      </td>
                      <td className={`py-2 text-xs ${statusColor(t.status)}`}>{t.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
