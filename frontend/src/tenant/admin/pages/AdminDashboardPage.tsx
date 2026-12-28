import { useEffect, useState } from 'react';
import { KpiCard } from '../../../shared/components/dashboard/KpiCard';
import { KpiGrid } from '../../../shared/components/dashboard/KpiGrid';
import { apiClient } from '../../../shared/services/apiClient';
import { EnergyPerformance } from '../devices/components/details/EnergyPerformance';

interface TenantAdminStats {
  total_sites?: number;
  total_devices: number;
  connected_devices: number;
  active_acquisition: number;
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<TenantAdminStats>({
    total_devices: 0,
    connected_devices: 0,
    active_acquisition: 0,
  });

  useEffect(() => {
    apiClient
      .get<TenantAdminStats>('/tenant/admin/dashboard')
      .then((res) => setStats(res.data))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <KpiGrid columns={4}>
        <KpiCard
          title="Total Sites"
          value={stats.total_sites ?? '—'}
          description="Registered sites"
        />
        <KpiCard
          title="Total Devices"
          value={stats.total_devices}
          description="Registered meters"
        />
        <KpiCard
          title="Connected Devices"
          value={stats.connected_devices}
          description="Currently online"
        />
        <KpiCard
          title="Active Acquisition"
          value={stats.active_acquisition}
          description="Acquiring data"
        />
      </KpiGrid>

      <EnergyPerformance />
    </div>
  );
}
