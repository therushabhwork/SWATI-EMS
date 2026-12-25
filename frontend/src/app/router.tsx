import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LoginPage } from '../shared/pages/LoginPage';
import { superAdminRoutes } from '../super-admin/routes/super-admin.routes';
import { tenantAdminRoutes } from '../tenant/admin/routes/admin.routes';
import { tenantUserRoutes } from '../tenant/users/routes/user.routes';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  ...superAdminRoutes,
  ...tenantAdminRoutes,
  ...tenantUserRoutes,
]);
