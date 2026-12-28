import { useEffect, useState } from 'react';
import { KpiCard } from '../../../shared/components/dashboard/KpiCard';
import { KpiGrid } from '../../../shared/components/dashboard/KpiGrid';
import { apiClient } from '../../../shared/services/apiClient';
import { EnergyPerformance } from '../../admin/devices/components/details/EnergyPerformance';

interface TenantUserStats {
  assigned_sites?: number;
  total_devices: number;
  connected_devices: number;
  disconnected_devices: number;
  active_acquisition: number;
  total_readings?: number;
}

export function UserDashboardPage() {
  const [stats, setStats] = useState<TenantUserStats>({
    total_devices: 0,
    connected_devices: 0,
    disconnected_devices: 0,
    active_acquisition: 0,
  });

  useEffect(() => {
    apiClient
      .get<TenantUserStats>('/tenant/admin/dashboard')
      .then((res) => setStats(res.data))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <KpiGrid>
        <KpiCard
          title="Assigned Sites"
          value={stats.assigned_sites ?? '—'}
          description="Accessible sites"
        />
        <KpiCard
          title="Assigned Devices"
          value={stats.total_devices}
          description="Accessible devices"
        />
        <KpiCard
          title="Connected Devices"
          value={stats.connected_devices}
          description="Currently online"
        />
        <KpiCard
          title="Disconnected Devices"
          value={stats.disconnected_devices}
          description="Require attention"
        />
        <KpiCard
          title="Active Acquisition"
          value={stats.active_acquisition}
          description="Active devices"
        />
        <KpiCard
          title="Total Readings"
          value={stats.total_readings ?? '—'}
          description="Available data"
        />
      </KpiGrid>

      <EnergyPerformance />
    </div>
  );
}
