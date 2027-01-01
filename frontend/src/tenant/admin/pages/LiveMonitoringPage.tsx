import { useEffect, useState } from 'react';
import { apiClient } from '../../../shared/services/apiClient';

export function LiveMonitoringPage() {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    const fetchLive = () => {
      apiClient.get('/tenant/admin/monitoring/live').then((res) => setRows(res.data)).catch(() => {});
    };
    fetchLive();
    const timer = setInterval(fetchLive, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Live Monitoring</h1>
        <span className="text-xs text-ems-muted">Auto-refreshing every 5s</span>
      </div>
      <div className="bg-ems-panel border border-ems-border rounded overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-ems-border text-xs text-ems-muted">
            <tr>
              <th className="px-4 py-2.5">Meter Name</th>
              <th className="px-4 py-2.5">Code</th>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Connection</th>
              <th className="px-4 py-2.5">Acquisition</th>
              <th className="px-4 py-2.5">Last Reading</th>
              <th className="px-4 py-2.5">Last Error</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-ems-border last:border-0">
                <td className="px-4 py-2.5 font-medium">{r.name}</td>
                <td className="px-4 py-2.5 font-medium">{r.code}</td>
                <td className="px-4 py-2.5">{r.name}</td>
                <td className="px-4 py-2.5">{r.connection_status}</td>
                <td className="px-4 py-2.5">{r.acquisition_status}</td>
                <td className="px-4 py-2.5 text-xs">{r.last_reading_at || '—'}</td>
                <td className="px-4 py-2.5 text-xs text-ems-danger">{r.last_error || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
