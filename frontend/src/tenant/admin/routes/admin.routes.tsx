import { RouteObject } from 'react-router-dom';
import { EditUserPage } from '../../../shared/components/users/edit/EditUserPage';
import { ProtectedRoute } from '../../../shared/components/ProtectedRoute';
import { TenantAdminLayout } from '../layouts/TenantAdminLayout';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { DeviceCreatePage } from '../pages/DeviceCreatePage';
import { DeviceDetailsPage } from '../pages/DeviceDetailsPage';
import { DeviceRegistersPage } from '../pages/DeviceRegistersPage';
import { DevicesPage } from '../pages/DevicesPage';
import { HistoricalReadingsPage } from '../pages/HistoricalReadingsPage';
import { LiveMonitoringPage } from '../pages/LiveMonitoringPage';
import { CompanyAdminCreateUserPage } from '../users/pages/CompanyAdminCreateUserPage';
import { CompanyDepartmentsPage } from '../users/pages/CompanyDepartmentsPage';
import { CompanyDepartmentUsersPage } from '../users/pages/CompanyDepartmentUsersPage';
import { CompanyUserDetailsPage } from '../users/pages/CompanyUserDetailsPage';

const Placeholder = ({ title }: { title: string }) => (
  <div className="bg-ems-panel border border-ems-border rounded p-4">
    <h1 className="text-lg font-semibold">{title}</h1>
  </div>
);

const tenantAdminChildren: RouteObject[] = [
  { path: 'dashboard', element: <AdminDashboardPage /> },
  { path: 'devices', element: <DevicesPage /> },
  { path: 'devices/create', element: <DeviceCreatePage /> },
  { path: 'devices/:id', element: <DeviceDetailsPage /> },
  { path: 'devices/:id/edit', element: <Placeholder title="Edit Device" /> },
  { path: 'devices/view/registers', element: <DeviceRegistersPage /> },
  { path: 'devices/:id/registers', element: <DeviceRegistersPage /> },
  { path: 'devices/:id/communication', element: <Placeholder title="Communication Settings" /> },
  { path: 'acquisition', element: <LiveMonitoringPage /> },
  { path: 'monitoring', element: <LiveMonitoringPage /> },
  { path: 'readings', element: <HistoricalReadingsPage /> },
  { path: 'reports', element: <Placeholder title="Reports" /> },
  { path: 'settings', element: <Placeholder title="Tenant Settings" /> },
  { path: 'users', element: <CompanyDepartmentsPage /> },
  { path: 'users/:deptId', element: <CompanyDepartmentUsersPage /> },
  { path: 'users/:deptId/new', element: <CompanyAdminCreateUserPage /> },
  { path: 'user/:userRef', element: <CompanyUserDetailsPage /> },
  { path: 'user/:userRef/edit', element: <EditUserPage scope="company_admin" /> },
];

export const tenantAdminRoutes: RouteObject[] = [
  {
    path: '/tenant/admin',
    element: (
      <ProtectedRoute allowedRoles={['TENANT_ADMIN', 'SUPER_ADMIN']}>
        <TenantAdminLayout />
      </ProtectedRoute>
    ),
    children: tenantAdminChildren,
  },
  {
    path: '/ca',
    element: (
      <ProtectedRoute allowedRoles={['TENANT_ADMIN', 'SUPER_ADMIN']}>
        <TenantAdminLayout />
      </ProtectedRoute>
    ),
    children: tenantAdminChildren,
  },
];
