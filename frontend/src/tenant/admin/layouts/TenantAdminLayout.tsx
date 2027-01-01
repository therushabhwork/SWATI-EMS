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
    items: [{ to: '/ca/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Energy & Monitoring',
    icon: Zap,
    items: [
      { to: '/ca/monitoring', label: 'Live Monitoring', icon: Activity },
      { to: '/ca/readings', label: 'Historical Readings', icon: History },
    ],
  },
  {
    title: 'Assets',
    icon: FolderKanban,
    items: [{ to: '/ca/devices', label: 'Devices', icon: Cpu }],
  },
  {
    title: 'Reports & System',
    icon: Sliders,
    items: [
      { to: '/ca/reports', label: 'Reports', icon: FileBarChart2 },
      { to: '/ca/users', label: 'Users', icon: Users },
      { to: '/ca/settings', label: 'Settings', icon: Settings },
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
