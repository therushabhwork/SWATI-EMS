import { Outlet } from 'react-router-dom';
import {
  Activity,
  Cpu,
  FileBarChart2,
  FolderKanban,
  History,
  Home,
  LayoutDashboard,
  Settings,
  Sliders,
  Users,
  Zap,
} from 'lucide-react';
import { AppLayout, NavSection } from '../../../shared/components/layout/AppLayout';

const tenantAdminSections: NavSection[] = [
  {
    title: 'Main',
    icon: Home,
    items: [{ to: '/tenant/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Energy & Monitoring',
    icon: Zap,
    items: [
      { to: '/tenant/admin/monitoring', label: 'Live Monitoring', icon: Activity },
      { to: '/tenant/admin/readings', label: 'Historical Readings', icon: History },
    ],
  },
  {
    title: 'Assets',
    icon: FolderKanban,
    items: [{ to: '/tenant/admin/devices', label: 'Devices', icon: Cpu }],
  },
  {
    title: 'Reports & System',
    icon: Sliders,
    items: [
      { to: '/tenant/admin/reports', label: 'Reports', icon: FileBarChart2 },
      { to: '/tenant/admin/users', label: 'Users', icon: Users },
      { to: '/tenant/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function TenantAdminLayout() {
  return (
    <div className="capitalize">
      <AppLayout
        brandTitle="EMS Company"
        brandSubtitle="Energy Management"
        headerTitle="Company Administration"
        sections={tenantAdminSections}
      >
        <Outlet />
      </AppLayout>
    </div>
  );
}
