import { RouteObject } from 'react-router-dom';
import { ProtectedRoute } from '../../../shared/components/ProtectedRoute';
import { HistoricalReadingsPage } from '../../admin/pages/HistoricalReadingsPage';
import { LiveMonitoringPage } from '../../admin/pages/LiveMonitoringPage';
import { TenantUserLayout } from '../layouts/TenantUserLayout';
import { UserDashboardPage } from '../pages/UserDashboardPage';

const Placeholder = ({ title }: { title: string }) => (
  <div className="bg-ems-panel border border-ems-border rounded p-4">
    <h1 className="text-lg font-semibold">{title}</h1>
  </div>
);

export const tenantUserRoutes: RouteObject[] = [
  {
    path: '/tenant/user',
    element: (
      <ProtectedRoute allowedRoles={['TENANT_USER', 'TENANT_ADMIN', 'SUPER_ADMIN']}>
        <TenantUserLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <UserDashboardPage /> },
      { path: 'devices', element: <LiveMonitoringPage /> },
      { path: 'devices/:id', element: <Placeholder title="Device Details" /> },
      { path: 'monitoring', element: <LiveMonitoringPage /> },
      { path: 'readings', element: <HistoricalReadingsPage /> },
      { path: 'reports', element: <Placeholder title="Reports" /> },
    ],
  },
];
