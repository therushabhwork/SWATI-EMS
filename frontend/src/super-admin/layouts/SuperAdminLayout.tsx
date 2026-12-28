import { Outlet } from 'react-router-dom';
import { Briefcase, Building2, Home, LayoutDashboard, Settings, Sliders, Users } from 'lucide-react';
import { AppLayout, NavSection } from '../../shared/components/layout/AppLayout';

const superAdminSections: NavSection[] = [
  {
    title: 'Main',
    icon: Home,
    items: [{ to: '/super-admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Organization',
    icon: Briefcase,
    items: [
      { to: '/super-admin/companies', label: 'Companies', icon: Building2 },
      { to: '/super-admin/users', label: 'Platform Users', icon: Users },
    ],
  },
  {
    title: 'System',
    icon: Sliders,
    items: [{ to: '/super-admin/settings', label: 'Settings', icon: Settings }],
  },
];

export function SuperAdminLayout() {
  return (
    <div className="capitalize">
      <AppLayout
        brandTitle="EMS Super Admin"
        brandSubtitle="Platform Administration"
        headerTitle="Platform Administration"
        sections={superAdminSections}
      >
        <Outlet />
      </AppLayout>
    </div>
  );
}
