import { useEffect, useState } from 'react';
import { KpiCard } from '../../shared/components/dashboard/KpiCard';
import { KpiGrid } from '../../shared/components/dashboard/KpiGrid';
import { apiClient } from '../../shared/services/apiClient';

interface SuperAdminStats {
  total_companies: number;
  active_companies: number;
  total_users: number;
  total_sites?: number;
  total_devices?: number;
  connected_devices?: number;
}

export function SuperAdminDashboardPage() {
  const [stats, setStats] = useState<SuperAdminStats>({
    total_companies: 0,
    active_companies: 0,
    total_users: 0,
  });

  useEffect(() => {
    apiClient
      .get<SuperAdminStats>('/super-admin/dashboard')
      .then((res) => setStats(res.data))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <KpiGrid columns={6}>
        <KpiCard
          title="Total Companies"
          value={stats.total_companies}
          description="Registered companies"
        />
        <KpiCard
          title="Active Companies"
          value={stats.active_companies}
          description="Currently active"
        />
        <KpiCard
          title="Platform Users"
          value={stats.total_users}
          description="Total platform users"
        />
        <KpiCard
          title="Total Sites"
          value={stats.total_sites ?? '—'}
          description="Across companies"
        />
        <KpiCard
          title="Total Devices"
          value={stats.total_devices ?? '—'}
          description="Registered meters"
        />
        <KpiCard
          title="Connected Devices"
          value={stats.connected_devices ?? '—'}
          description="Currently online"
        />
      </KpiGrid>
    </div>
  );
}
