import { Outlet, NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  PiggyBank,
  BarChart3,
  Settings,
  Menu,
  X,
  LogOut,
  Wallet,
} from 'lucide-react';
import { useUIStore } from '../stores/uiStore';
import { useAuthStore } from '../stores/authStore';
import { ThemeToggle } from './ThemeToggle';
import { ToastContainer } from './Toast';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/transactions', icon: Receipt, label: 'Transactions' },
  { to: '/savings', icon: PiggyBank, label: 'Savings' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Layout() {
  const { sidebarOpen, setSidebarOpen } = useUIStore();
  const { logout, user } = useAuthStore();

  return (
    <div className="flex min-h-screen bg-bg text-text antialiased">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 min-w-64 border-r border-border-subtle bg-surface/80 backdrop-blur-xl sticky top-0 h-screen z-30 flex-shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-border-subtle flex-shrink-0">
          <div className="w-9 h-9 rounded-xl brand-mark flex items-center justify-center">
            <Wallet size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-text leading-tight">SpendWise</h1>
            <p className="text-xs text-text-muted">Money, made clear</p>
          </div>
        </div>

        {/* Nav Links (Scrollable if viewport height is small) */}
        <nav className="flex-1 py-4 px-3 overflow-y-auto no-scrollbar">
          <ul className="space-y-1">
            {navItems.map(item => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive
                      ? 'bg-accent-glow text-accent font-semibold shadow-[inset_3px_0_0_var(--color-accent)]'
                      : 'text-text-secondary hover:bg-surface-2 hover:text-text'
                    }`
                  }
                >
                  <item.icon size={18} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Bottom section (Pinned to bottom) */}
        <div className="p-4 border-t border-border-subtle flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-text-muted">Theme</span>
            <ThemeToggle />
          </div>
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-2">
            <div className="w-8 h-8 rounded-full brand-mark flex items-center justify-center text-white text-xs font-bold shadow-sm flex-shrink-0">
              {user?.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text truncate">
                {user?.displayName || user?.email || 'Guest'}
              </p>
              <p className="text-xs text-text-muted truncate">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              className="btn-ghost btn-icon flex-shrink-0"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="backdrop lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside
        className={`lg:hidden fixed top-0 left-0 h-full w-72 bg-surface border-r border-border-subtle z-50 transform transition-transform duration-300 flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg brand-mark flex items-center justify-center">
              <Wallet size={18} className="text-white" />
            </div>
            <span className="font-semibold text-text">SpendWise</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="btn-ghost btn-icon">
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 py-4 px-3 overflow-y-auto">
          <ul className="space-y-1">
            {navItems.map(item => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${isActive
                      ? 'bg-accent-glow text-accent font-semibold shadow-[inset_3px_0_0_var(--color-accent)]'
                      : 'text-text-secondary hover:bg-surface-2'
                    }`
                  }
                >
                  <item.icon size={18} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="p-4 border-t border-border-subtle bg-surface">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-text-muted">Theme</span>
            <ThemeToggle />
          </div>
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-2">
            <div className="w-8 h-8 rounded-full brand-mark flex items-center justify-center text-white text-xs font-bold shadow-sm flex-shrink-0">
              {user?.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text truncate">
                {user?.displayName || user?.email || 'Guest'}
              </p>
              <p className="text-xs text-text-muted truncate">{user?.email}</p>
            </div>
            <button onClick={logout} className="btn-ghost btn-icon flex-shrink-0">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <main className="flex-1 min-w-0 min-h-screen flex flex-col">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-20 glass px-4 py-3 flex items-center justify-between">
          <button onClick={() => setSidebarOpen(true)} className="btn-ghost btn-icon">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg brand-mark flex items-center justify-center">
              <Wallet size={14} className="text-white" />
            </div>
            <span className="font-semibold text-sm text-text">SpendWise</span>
          </div>
          <ThemeToggle />
        </header>

        {/* Page Content */}
        <div className="flex-1 p-4 pb-28 md:p-6 md:pb-28 lg:p-8 w-full max-w-7xl mx-auto">
          <Outlet />
        </div>

        {/* Mobile bottom nav */}
        <nav
          className="lg:hidden fixed inset-x-3 z-30 floating-nav rounded-[26px]"
          style={{ bottom: 'calc(12px + env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center justify-between gap-1 p-1.5">
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex-1 flex flex-col items-center gap-0.5 py-2 rounded-[20px] transition-all duration-200 ${isActive
                    ? 'bg-accent-glow text-accent shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-accent)_25%,transparent)]'
                    : 'text-text-muted active:scale-95'
                  }`
                }
              >
                <item.icon size={20} />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </main>

      <ToastContainer />
    </div>
  );
}
