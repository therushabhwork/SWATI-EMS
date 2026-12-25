import { useEffect, useState } from 'react';
import { apiClient } from '../../shared/services/apiClient';

export function SuperAdminDashboardPage() {
  const [stats, setStats] = useState({ total_companies: 0, active_companies: 0, total_users: 0 });

  useEffect(() => {
    apiClient.get('/super-admin/dashboard').then((res) => setStats(res.data)).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Super Admin Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-ems-panel border border-ems-border rounded p-4">
          <div className="text-xs text-ems-muted">Total Companies</div>
          <div className="text-2xl font-semibold mt-1">{stats.total_companies}</div>
        </div>
        <div className="bg-ems-panel border border-ems-border rounded p-4">
          <div className="text-xs text-ems-muted">Active Companies</div>
          <div className="text-2xl font-semibold text-ems-success mt-1">{stats.active_companies}</div>
        </div>
        <div className="bg-ems-panel border border-ems-border rounded p-4">
          <div className="text-xs text-ems-muted">Total Platform Users</div>
          <div className="text-2xl font-semibold mt-1">{stats.total_users}</div>
        </div>
      </div>
    </div>
  );
}
