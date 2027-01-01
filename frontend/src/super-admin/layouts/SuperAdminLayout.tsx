import { Outlet } from 'react-router-dom';
import { Briefcase, Building2, Home, LayoutDashboard, Settings, Sliders, Users } from 'lucide-react';
import { AppLayout, NavSection } from '../../shared/components/layout/AppLayout';

const superAdminSections: NavSection[] = [
  {
    title: 'Main',
    icon: Home,
    items: [{ to: '/sa/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Organization',
    icon: Briefcase,
    items: [
      { to: '/sa/companies', label: 'Companies', icon: Building2 },
      { to: '/sa/users', label: 'Platform Users', icon: Users },
    ],
  },
  {
    title: 'System',
    icon: Sliders,
    items: [{ to: '/sa/settings', label: 'Settings', icon: Settings }],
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
