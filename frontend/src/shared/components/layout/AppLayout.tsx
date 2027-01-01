import { ReactNode, useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  LucideIcon,
  Menu,
  Moon,
  Settings,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../../app/providers/AuthProvider';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  title: string;
  icon?: LucideIcon;
  items: NavItem[];
}

interface AppLayoutProps {
  brandTitle: string;
  brandSubtitle?: string;
  headerTitle: string;
  sections: NavSection[];
  children: ReactNode;
}

export function AppLayout({
  brandTitle,
  brandSubtitle = 'Energy Management System',
  headerTitle,
  sections,
  children,
}: AppLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [topbarProfileOpen, setTopbarProfileOpen] = useState(false);
  const { isDark: darkMode, toggleTheme } = useTheme();
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const toggleSection = (title: string) => {
    setCollapsedSections((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const initials = (user?.full_name || user?.email || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const currentPageLabel = (() => {
    for (const s of sections) {
      for (const item of s.items) {
        if (location.pathname.startsWith(item.to)) {
          return item.label;
        }
      }
    }
    return headerTitle;
  })();

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderNav = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-[var(--header-height)] flex items-center justify-between px-4 border-b border-ems-border shrink-0">
        {(!collapsed || isMobile) && (
          <div className="min-w-0">
            <div className="text-sm font-bold text-ems-text truncate">{brandTitle}</div>
            <div className="text-[11px] text-ems-muted truncate">{brandSubtitle}</div>
          </div>
        )}
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-md text-ems-muted hover:text-ems-text hover:bg-ems-bg"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="p-1.5 rounded-md text-ems-muted hover:text-ems-text hover:bg-ems-bg ml-auto"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-2.5">
        {sections.map((section) => {
          const isSectionCollapsed = Boolean(collapsedSections[section.title]);
          const SectionIcon = section.icon;
          return (
            <div key={section.title} className="space-y-1">
              {(!collapsed || isMobile) ? (
                <button
                  type="button"
                  onClick={() => toggleSection(section.title)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md bg-ems-bg/70 hover:bg-ems-bg text-[11px] font-semibold tracking-wider text-ems-text transition-colors"
                >
                  <span className="flex items-center gap-2">
                    {SectionIcon && <SectionIcon className="w-3.5 h-3.5 shrink-0" />}
                    <span>{section.title}</span>
                  </span>
                  {isSectionCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              ) : (
                SectionIcon && (
                  <div
                    title={section.title}
                    className="flex items-center justify-center py-1 text-ems-text"
                  >
                    <SectionIcon className="w-4 h-4" />
                  </div>
                )
              )}
              {!(collapsed && !isMobile) && !isSectionCollapsed && (
                <div className="ml-3 pl-3 border-l border-ems-border space-y-0.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = location.pathname.startsWith(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={`relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm transition-colors ${
                          active
                            ? 'bg-ems-primary-light text-ems-primary font-semibold'
                            : 'text-ems-text hover:bg-ems-bg'
                        }`}
                      >
                        <span className="absolute -left-3 top-1/2 w-2.5 h-px bg-ems-border" />
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Profile Switcher */}
      <div className="relative p-2.5 border-t border-ems-border shrink-0">
        {profileOpen && (
          <div
            className={`absolute bg-ems-surface border border-ems-border rounded-lg shadow-md py-1.5 z-40 ${
              collapsed && !isMobile
                ? 'left-full bottom-2 ml-2 w-56'
                : 'bottom-full left-2.5 right-2.5 mb-1.5'
            }`}
          >
            <div className="px-3 py-1.5 border-b border-ems-border">
              <div className="text-[11px] font-medium text-ems-muted">Switch Account</div>
              <div className="text-xs font-semibold text-ems-text truncate mt-0.5">
                {user?.full_name || 'User'}
              </div>
              <div className="text-[11px] text-ems-muted truncate normal-case">
                {user?.email ?? ''}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-ems-text hover:bg-ems-bg"
            >
              <span className="flex items-center gap-2">
                <Moon className="w-3.5 h-3.5 text-ems-muted" />
                <span>Dark Mode</span>
              </span>
              <span
                className={`w-7 h-4 rounded-full p-0.5 transition-colors ${
                  darkMode ? 'bg-ems-primary' : 'bg-ems-border'
                }`}
              >
                <span
                  className={`block w-3 h-3 rounded-full bg-ems-surface transition-transform ${
                    darkMode ? 'translate-x-3' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setProfileOpen(false)}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-ems-text hover:bg-ems-bg"
            >
              <Settings className="w-3.5 h-3.5 text-ems-muted" />
              <span>Manage Account</span>
            </button>
            <div className="my-1 border-t border-ems-border" />
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[var(--status-disconnected)] hover:bg-ems-bg"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => setProfileOpen((prev) => !prev)}
          className={`w-full flex items-center gap-2.5 p-1.5 rounded-md hover:bg-ems-bg transition-colors text-left ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
        >
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-ems-primary-light text-ems-primary text-xs font-semibold flex items-center justify-center">
              {initials}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-connected)] border-2 border-ems-surface" />
          </div>
          {(!collapsed || isMobile) && (
            <>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-ems-text truncate">
                  {user?.full_name || 'User'}
                </div>
                <div className="text-[11px] text-ems-muted truncate normal-case">
                  {user?.email ?? ''}
                </div>
              </div>
              <ChevronsUpDown className="w-3.5 h-3.5 text-ems-muted shrink-0" />
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ems-bg text-ems-text font-sans">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-ems-surface border-r border-ems-border shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[var(--sidebar-collapsed-width)]' : 'w-[var(--sidebar-width)]'
        }`}
      >
        {renderNav(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[var(--sidebar-width)] bg-ems-surface border-r border-ems-border h-full">
            {renderNav(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[var(--header-height)] bg-ems-surface border-b border-ems-border flex items-center justify-between px-4 lg:px-6 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-ems-muted hover:text-ems-text hover:bg-ems-bg"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-ems-primary-light text-ems-primary text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <span className="font-medium text-ems-text hidden sm:inline">
                  {user?.full_name || 'User'}
                </span>
                <ChevronsUpDown className="w-3.5 h-3.5 text-ems-muted hidden sm:inline" />
              </div>
              <ChevronRight className="w-4 h-4 text-ems-muted shrink-0" />
              <span className="font-medium text-ems-text truncate">{currentPageLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="p-2 rounded-full border border-ems-border text-ems-muted hover:text-ems-text hover:bg-ems-bg"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setTopbarProfileOpen((p) => !p)}
                className="flex items-center gap-2.5 py-1 px-1.5 rounded-md hover:bg-ems-bg transition-colors text-left"
              >
                <div className="w-8 h-8 rounded-full bg-ems-primary-light text-ems-primary text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="hidden sm:block min-w-0">
                  <div className="text-xs font-semibold text-ems-text truncate">
                    {user?.full_name || 'User'}
                  </div>
                  <div className="text-[11px] text-ems-muted truncate normal-case">
                    {user?.email ?? ''}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-ems-muted hidden sm:inline shrink-0" />
              </button>

              {topbarProfileOpen && (
                <div className="absolute right-0 mt-1.5 w-48 bg-ems-surface border border-ems-border rounded-lg shadow-md py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => setTopbarProfileOpen(false)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-ems-text hover:bg-ems-bg"
                  >
                    <User className="w-3.5 h-3.5 text-ems-muted" />
                    <span>Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTopbarProfileOpen(false)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-ems-text hover:bg-ems-bg"
                  >
                    <Settings className="w-3.5 h-3.5 text-ems-muted" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-ems-text hover:bg-ems-bg"
                  >
                    <span className="flex items-center gap-2">
                      <Moon className="w-3.5 h-3.5 text-ems-muted" />
                      <span>Dark Mode</span>
                    </span>
                    <span
                      className={`w-7 h-4 rounded-full p-0.5 transition-colors ${
                        darkMode ? 'bg-ems-primary' : 'bg-ems-border'
                      }`}
                    >
                      <span
                        className={`block w-3 h-3 rounded-full bg-ems-surface transition-transform ${
                          darkMode ? 'translate-x-3' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                  <div className="my-1 border-t border-ems-border" />
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[var(--status-disconnected)] hover:bg-ems-bg"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-2 pb-2 pt-1 md:px-3 md:pb-3 md:pt-1.5">
          <div className="bg-ems-surface rounded-lg px-3 pb-3 pt-1.5 md:px-4 md:pb-4 md:pt-2 min-h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
