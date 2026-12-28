import { Outlet } from 'react-router-dom';
import { Activity, Cpu, FileBarChart2, FolderKanban, History, Home, LayoutDashboard, Zap } from 'lucide-react';
import { AppLayout, NavSection } from '../../../shared/components/layout/AppLayout';

const tenantUserSections: NavSection[] = [
  {
    title: 'Main',
    icon: Home,
    items: [{ to: '/tenant/user/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Energy & Monitoring',
    icon: Zap,
    items: [
      { to: '/tenant/user/monitoring', label: 'Live Monitoring', icon: Activity },
      { to: '/tenant/user/readings', label: 'Historical Readings', icon: History },
    ],
  },
  {
    title: 'Assets & Reports',
    icon: FolderKanban,
    items: [
      { to: '/tenant/user/devices', label: 'Devices', icon: Cpu },
      { to: '/tenant/user/reports', label: 'Reports', icon: FileBarChart2 },
    ],
  },
];

export function TenantUserLayout() {
  return (
    <AppLayout
      brandTitle="EMS Portal"
      brandSubtitle="Energy Monitoring"
      headerTitle="Energy Operations"
      sections={tenantUserSections}
    >
      <Outlet />
    </AppLayout>
  );
}
