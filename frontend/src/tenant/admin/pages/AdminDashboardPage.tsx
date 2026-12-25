import { useEffect, useState } from 'react';
import { apiClient } from '../../../shared/services/apiClient';

export function AdminDashboardPage() {
  const [stats, setStats] = useState({
    total_devices: 0,
    connected_devices: 0,
    disconnected_devices: 0,
    active_acquisition: 0,
  });

  useEffect(() => {
    apiClient.get('/tenant/admin/dashboard').then((res) => setStats(res.data)).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Tenant Admin Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-ems-panel border border-ems-border rounded p-4">
          <div className="text-xs text-ems-muted">Total Devices</div>
          <div className="text-2xl font-semibold mt-1">{stats.total_devices}</div>
        </div>
        <div className="bg-ems-panel border border-ems-border rounded p-4">
          <div className="text-xs text-ems-muted">Connected Devices</div>
          <div className="text-2xl font-semibold text-ems-success mt-1">{stats.connected_devices}</div>
        </div>
        <div className="bg-ems-panel border border-ems-border rounded p-4">
          <div className="text-xs text-ems-muted">Disconnected Devices</div>
          <div className="text-2xl font-semibold text-ems-danger mt-1">{stats.disconnected_devices}</div>
        </div>
        <div className="bg-ems-panel border border-ems-border rounded p-4">
          <div className="text-xs text-ems-muted">Active Acquisition</div>
          <div className="text-2xl font-semibold text-ems-primary mt-1">{stats.active_acquisition}</div>
        </div>
      </div>
    </div>
  );
}
