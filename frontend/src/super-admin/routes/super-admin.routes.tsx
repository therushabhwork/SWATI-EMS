import { RouteObject } from 'react-router-dom';
import { ProtectedRoute } from '../../shared/components/ProtectedRoute';
import { SuperAdminLayout } from '../layouts/SuperAdminLayout';
import { CompaniesPage } from '../pages/CompaniesPage';
import { SuperAdminDashboardPage } from '../pages/SuperAdminDashboardPage';

const Placeholder = ({ title }: { title: string }) => (
  <div className="bg-ems-panel border border-ems-border rounded p-4">
    <h1 className="text-lg font-semibold">{title}</h1>
  </div>
);

export const superAdminRoutes: RouteObject[] = [
  {
    path: '/super-admin',
    element: (
      <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
        <SuperAdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <SuperAdminDashboardPage /> },
      { path: 'companies', element: <CompaniesPage /> },
      { path: 'companies/create', element: <CompaniesPage /> },
      { path: 'companies/:id', element: <Placeholder title="Company Details" /> },
      { path: 'users', element: <Placeholder title="Platform Users" /> },
      { path: 'settings', element: <Placeholder title="Platform Settings" /> },
    ],
  },
];
