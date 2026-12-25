import { Navigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider';

interface Props {
  allowedRoles: string[];
  children: JSX.Element;
}

export function ProtectedRoute({ allowedRoles, children }: Props) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  const hasRole = user.is_super_admin
    ? allowedRoles.includes('SUPER_ADMIN')
    : user.roles.some((r) => allowedRoles.includes(r));
  if (!hasRole) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
