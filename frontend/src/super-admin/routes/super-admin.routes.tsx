import { RouteObject } from 'react-router-dom';
import { EditUserPage } from '../../shared/components/users/edit/EditUserPage';
import { ProtectedRoute } from '../../shared/components/ProtectedRoute';
import { SuperAdminLayout } from '../layouts/SuperAdminLayout';
import { CompaniesPage } from '../pages/CompaniesPage';
import { CompanyDetailsPage } from '../pages/CompanyDetailsPage';
import { CompanyProvisioningPage } from '../pages/CompanyProvisioningPage';
import { DepartmentUsersPage } from '../departments/pages/DepartmentUsersPage';
import { PlatformUsersPage } from '../departments/pages/PlatformUsersPage';
import { SuperAdminCreateUserPage } from '../departments/pages/SuperAdminCreateUserPage';
import { UserDetailsPage } from '../departments/pages/UserDetailsPage';
import { SuperAdminDashboardPage } from '../pages/SuperAdminDashboardPage';
import { IngestionMonitoringPage } from '../pages/IngestionMonitoringPage';

const Placeholder = ({ title }: { title: string }) => (
  <div className="bg-ems-panel border border-ems-border rounded p-4">
    <h1 className="text-lg font-semibold">{title}</h1>
  </div>
);

const superAdminChildren: RouteObject[] = [
  { path: 'dashboard', element: <SuperAdminDashboardPage /> },
  { path: 'ingestion-monitoring', element: <IngestionMonitoringPage /> },
  { path: 'companies', element: <CompaniesPage /> },
  { path: 'companies/create', element: <CompanyProvisioningPage /> },
  { path: 'companies/details', element: <CompanyDetailsPage /> },
  { path: 'company', element: <CompanyDetailsPage /> },
  { path: 'companies/view', element: <CompanyDetailsPage /> },
  { path: 'companies/:id', element: <CompanyDetailsPage /> },
  { path: 'departments/:deptId', element: <DepartmentUsersPage /> },
  { path: 'users/:deptId', element: <DepartmentUsersPage /> },
  { path: 'users/:deptId/new', element: <SuperAdminCreateUserPage /> },
  { path: 'user/:userId', element: <UserDetailsPage /> },
  { path: 'user/:userId/edit', element: <EditUserPage scope="super_admin" /> },
  { path: 'companies/:id/departments/:deptId', element: <DepartmentUsersPage /> },
  { path: 'companies/:id/departments/:deptId/users', element: <DepartmentUsersPage /> },
  { path: 'companies/:id/departments/:deptId/users/:userId', element: <UserDetailsPage /> },
  { path: 'users', element: <PlatformUsersPage /> },
  { path: 'settings', element: <Placeholder title="Platform Settings" /> },
];

export const superAdminRoutes: RouteObject[] = [
  {
    path: '/super-admin',
    element: (
      <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
        <SuperAdminLayout />
      </ProtectedRoute>
    ),
    children: superAdminChildren,
  },
  {
    path: '/sa',
    element: (
      <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
        <SuperAdminLayout />
      </ProtectedRoute>
    ),
    children: superAdminChildren,
  },
];
