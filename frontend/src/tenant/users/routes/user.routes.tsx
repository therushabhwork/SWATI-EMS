import { RouteObject } from 'react-router-dom';
import { ProtectedRoute } from '../../../shared/components/ProtectedRoute';
import { HistoricalReadingsPage } from '../../admin/pages/HistoricalReadingsPage';
import { LiveMonitoringPage } from '../../admin/pages/LiveMonitoringPage';
import { TenantUserLayout } from '../layouts/TenantUserLayout';
import { UserDashboardPage } from '../pages/UserDashboardPage';
import { UserDeviceCreatePage } from '../pages/UserDeviceCreatePage';
import { UserDevicesPage } from '../pages/UserDevicesPage';
import { UserHistoricalReadingsPage } from '../pages/UserHistoricalReadingsPage';

const Placeholder = ({ title }: { title: string }) => (
  <div className="bg-ems-panel border border-ems-border rounded p-4">
    <h1 className="text-lg font-semibold">{title}</h1>
  </div>
);

const tenantUserChildren: RouteObject[] = [
  { path: 'dashboard', element: <UserDashboardPage /> },
  { path: 'profile', element: <Placeholder title="User Profile" /> },
  { path: 'security', element: <Placeholder title="Account Security" /> },
  { path: 'devices', element: <UserDevicesPage /> },
  { path: 'devices/create', element: <UserDeviceCreatePage /> },
  { path: 'devices/:id', element: <Placeholder title="Device Details" /> },
  { path: 'monitoring', element: <LiveMonitoringPage /> },
  { path: 'readings', element: <UserHistoricalReadingsPage /> },
  { path: 'reports', element: <Placeholder title="Reports" /> },
];

export const tenantUserRoutes: RouteObject[] = [
  {
    path: '/tenant/user',
    element: (
      <ProtectedRoute allowedRoles={['TENANT_USER', 'TENANT_ADMIN', 'SUPER_ADMIN']}>
        <TenantUserLayout />
      </ProtectedRoute>
    ),
    children: tenantUserChildren,
  },
  {
    path: '/cu',
    element: (
      <ProtectedRoute allowedRoles={['TENANT_USER', 'TENANT_ADMIN', 'SUPER_ADMIN']}>
        <TenantUserLayout />
      </ProtectedRoute>
    ),
    children: tenantUserChildren,
  },
];
