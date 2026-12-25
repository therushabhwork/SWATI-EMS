import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Cpu, FileText, Gauge, LayoutDashboard, LogOut, Menu, Radio, Settings, Users, X } from 'lucide-react';
import { useAuth } from '../../../app/providers/AuthProvider';

const navItems = [
  { to: '/tenant/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tenant/admin/devices', label: 'Devices', icon: Cpu },
  { to: '/tenant/admin/acquisition', label: 'Acquisition', icon: Activity },
  { to: '/tenant/admin/monitoring', label: 'Live Monitoring', icon: Radio },
  { to: '/tenant/admin/readings', label: 'Historical Readings', icon: Gauge },
  { to: '/tenant/admin/reports', label: 'Reports', icon: FileText },
  { to: '/tenant/admin/users', label: 'Users', icon: Users },
  { to: '/tenant/admin/settings', label: 'Settings', icon: Settings },
];

export function TenantAdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-ems-bg text-ems-text">
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-60 bg-ems-panel border-r border-ems-border transform transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 flex items-center justify-between px-4 border-b border-ems-border font-semibold text-sm">
          <span>EMS Tenant Admin</span>
          <button className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded text-sm border ${
                  active
                    ? 'bg-blue-50 text-ems-primary border-blue-200 font-medium'
                    : 'border-transparent hover:bg-gray-50 text-ems-text'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-ems-panel border-b border-ems-border flex items-center justify-between px-4">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-medium text-ems-muted">Industrial Energy Management</span>
          <div className="flex items-center gap-3">
            <span className="text-xs text-ems-muted hidden sm:inline">{user?.email}</span>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-ems-border rounded hover:bg-gray-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
