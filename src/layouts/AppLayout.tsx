import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  PieChart,
  Plus,
  Repeat,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  Tag,
  Target,
  User,
  WifiOff,
  X
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Dropdown, Popover } from '../components/ui/DropdownPopover';
import { Select } from '../components/ui/FormControls';
import { CommandPalette } from '../components/app/CommandPalette';
import { TransactionModal } from '../components/app/TransactionModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { CURRENCIES } from '../lib/constants';
import type { CurrencyCode, TransactionType } from '../types/finance';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/app/reports', label: 'Reports', icon: FileText }
    ]
  },
  {
    label: 'Money',
    items: [
      { to: '/app/transactions', label: 'Transactions', icon: ListChecks },
      { to: '/app/expenses', label: 'Expenses', icon: ArrowDownCircle },
      { to: '/app/income', label: 'Income', icon: ArrowUpCircle },
      { to: '/app/budgets', label: 'Budgets', icon: PieChart },
      { to: '/app/categories', label: 'Categories', icon: Tag }
    ]
  },
  {
    label: 'Planning',
    items: [
      { to: '/app/goals', label: 'Goals', icon: Target },
      { to: '/app/recurring', label: 'Recurring', icon: Repeat },
      { to: '/app/accounts', label: 'Accounts', icon: Landmark }
    ]
  },
  {
    label: 'Account',
    items: [
      { to: '/app/notifications', label: 'Notifications', icon: Bell },
      { to: '/app/profile', label: 'Profile', icon: User },
      { to: '/app/settings', label: 'Settings', icon: Settings },
      { to: '/app/security', label: 'Security', icon: Shield },
      { to: '/app/help', label: 'Help', icon: HelpCircle }
    ]
  }
];

export function AppLayout() {
  const { user, role, workspace, saving, updateWorkspace, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>('expense');
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  const unreadCount = workspace.notifications.filter((n) => !n.read).length;
  const isAdminUser = ['super_admin', 'admin', 'support_agent', 'analyst'].includes(role);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const openQuickTx = (type: TransactionType) => {
    setTxModalType(type);
    setTxModalOpen(true);
  };

  const markAllNotificationsRead = () => {
    updateWorkspace((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true }))
    }));
  };

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', background: 'var(--bg-canvas)' }}>
      <a href="#app-main" className="skip-link">Skip to workspace</a>

      {/* Desktop Sidebar */}
      <aside
        className="sw-app-sidebar no-print"
        aria-label="Workspace navigation"
        style={{
          width: collapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)',
          flexShrink: 0,
          background: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          position: 'sticky',
          top: 0,
          height: '100dvh',
          transition: 'width 0.2s var(--ease-standard)'
        }}
      >
        <div
          style={{
            height: 'var(--topbar-height)',
            paddingInline: collapsed ? '0.9rem' : '1.1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            borderBottom: '1px solid var(--border-subtle)'
          }}
        >
          <Link to="/app/dashboard" aria-label="SpendWise dashboard">
            <BrandLogo size={30} showText={!collapsed} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="sw-btn sw-btn-ghost sw-btn-icon"
              style={{ width: 32, minWidth: 32, height: 32, minHeight: 32 }}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        <nav style={{ flex: 1, overflowY: 'auto', padding: '0.85rem 0.65rem', display: 'grid', gap: '1rem', alignContent: 'start' }}>
          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="sw-btn sw-btn-ghost sw-btn-icon"
              style={{ marginInline: 'auto' }}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          )}

          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <div className="t-label" style={{ padding: '0 0.6rem 0.35rem', fontSize: '0.68rem' }}>
                  {group.label}
                </div>
              )}
              <div style={{ display: 'grid', gap: '0.15rem' }}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={collapsed ? item.label : undefined}
                      style={({ isActive }) => ({
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: collapsed ? 'center' : 'space-between',
                        gap: '0.65rem',
                        padding: collapsed ? '0.6rem' : '0.55rem 0.7rem',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '0.86rem',
                        fontWeight: isActive ? 700 : 500,
                        background: isActive ? 'var(--brand-primary-soft)' : 'transparent',
                        color: isActive ? 'var(--brand-primary)' : 'var(--text-secondary)',
                        minHeight: 40
                      })}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <Icon size={17} aria-hidden="true" />
                        {!collapsed && <span>{item.label}</span>}
                      </span>
                      {!collapsed && item.to === '/app/notifications' && unreadCount > 0 && (
                        <span className="sw-badge sw-badge-brand t-money" style={{ padding: '0.05rem 0.45rem', fontSize: '0.7rem' }}>
                          {unreadCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}

          {isAdminUser && (
            <div style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <NavLink
                to="/admin"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  gap: '0.65rem',
                  padding: '0.55rem 0.7rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  color: 'var(--brand-secondary)'
                }}
              >
                <ShieldCheck size={17} aria-hidden="true" />
                {!collapsed && <span>Admin Console</span>}
              </NavLink>
            </div>
          )}
        </nav>
      </aside>

      {/* Main Column */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header
          className="sw-topbar no-print"
          style={{
            height: 'var(--topbar-height)',
            background: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-subtle)',
            paddingInline: 'clamp(0.85rem, 2.5vw, 1.5rem)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            position: 'sticky',
            top: 0,
            zIndex: 'var(--z-sticky)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
            <button
              type="button"
              className="sw-btn sw-btn-ghost sw-btn-icon sw-mobile-only"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              style={{ display: 'none' }}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="sw-btn sw-btn-outline sw-btn-sm"
              style={{ color: 'var(--text-muted)', minWidth: 'min(230px, 42vw)', justifyContent: 'space-between' }}
              aria-label="Open global search and commands (Ctrl+K)"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Search size={14} aria-hidden="true" />
                <span className="sw-hide-xs">Search or jump…</span>
              </span>
              <kbd className="sw-hide-xs" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', opacity: 0.75 }}>Ctrl+K</kbd>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            {saving && <span className="t-caption sw-hide-xs">Syncing…</span>}

            <Button size="sm" leftIcon={<Plus size={15} />} onClick={() => openQuickTx('expense')}>
              <span className="sw-hide-xs">Add Expense</span>
            </Button>

            <Select
              aria-label="Workspace display currency"
              size="sm"
              align="right"
              minMenuWidth={210}
              containerClassName="sw-hide-sm"
              value={workspace.userPreferences.currency}
              onChange={(e) => {
                const code = e.target.value as CurrencyCode;
                updateWorkspace((prev) => ({
                  ...prev,
                  userPreferences: { ...prev.userPreferences, currency: code }
                }), `Currency set to ${code}`);
              }}
              style={{ width: 'auto', minHeight: 36, fontFamily: 'var(--font-mono)' }}
              options={Object.values(CURRENCIES).map((c) => ({
                value: c.code,
                label: `${c.symbol} ${c.code}`
              }))}
            />

            <Popover
              width={320}
              trigger={(isOpen, toggle) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={`Notifications (${unreadCount} unread)`}
                  aria-expanded={isOpen}
                  className="sw-btn sw-btn-ghost sw-btn-icon"
                  style={{ position: 'relative' }}
                >
                  <Bell size={18} aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 6,
                        right: 6,
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: 'var(--color-danger)'
                      }}
                    />
                  )}
                </button>
              )}
            >
              {(close) => (
                <div>
                  <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="t-card">Notifications</span>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllNotificationsRead} className="sw-btn sw-btn-ghost sw-btn-sm">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                    {workspace.notifications.length === 0 ? (
                      <p className="t-caption" style={{ padding: '1.5rem 1rem', textAlign: 'center' }}>
                        No notifications yet. Budget warnings and milestones appear here.
                      </p>
                    ) : (
                      workspace.notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          style={{
                            padding: '0.75rem 1rem',
                            borderBottom: '1px solid var(--border-subtle)',
                            background: n.read ? 'transparent' : 'var(--brand-primary-soft)'
                          }}
                        >
                          <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{n.title}</div>
                          <div className="t-caption">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                  <div style={{ padding: '0.6rem', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                    <Link
                      to="/app/notifications"
                      onClick={close}
                      style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--brand-primary)' }}
                    >
                      Open Notification Center
                    </Link>
                  </div>
                </div>
              )}
            </Popover>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                const next = theme === 'dark' ? 'light' : 'dark';
                toggleTheme();
                updateWorkspace((prev) => ({
                  ...prev,
                  userPreferences: { ...prev.userPreferences, theme: next }
                }));
              }}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </Button>

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="sw-btn sw-btn-outline sw-btn-sm"
                  aria-label="Account menu"
                >
                  <User size={15} aria-hidden="true" />
                  <span className="sw-hide-xs" style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {workspace.userPreferences.userName || user?.email?.split('@')[0] || 'Account'}
                  </span>
                </button>
              }
              items={[
                { id: 'prof', label: 'Profile', icon: <User size={15} />, onSelect: () => navigate('/app/profile') },
                { id: 'set', label: 'Settings', icon: <Settings size={15} />, onSelect: () => navigate('/app/settings') },
                { id: 'sec', label: 'Security', icon: <Shield size={15} />, onSelect: () => navigate('/app/security') },
                ...(isAdminUser ? [{ id: 'adm', label: 'Admin Console', icon: <ShieldCheck size={15} />, onSelect: () => navigate('/admin') }] : []),
                { id: 'out', label: 'Sign out', icon: <LogOut size={15} />, danger: true, onSelect: () => void signOut('local') }
              ]}
            />
          </div>
        </header>

        {!online && (
          <div role="status" style={{ background: 'var(--color-warning-soft)', borderBottom: '1px solid var(--color-warning-border)', padding: '0.55rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600 }}>
            <WifiOff size={15} aria-hidden="true" />
            <span>You are offline. Changes made now cannot sync to Supabase until your connection returns.</span>
          </div>
        )}

        <main
          id="app-main"
          style={{
            flex: 1,
            padding: 'clamp(1rem, 2.5vw, 1.75rem)',
            paddingBottom: 'calc(5.25rem + env(safe-area-inset-bottom))',
            maxWidth: 1340,
            width: '100%',
            marginInline: 'auto'
          }}
        >
          <Outlet context={{ openQuickTx }} />
        </main>
      </div>

      {/* Mobile Bottom Navigation (Max 5 items per UX guidelines) */}
      <nav
        aria-label="Mobile navigation"
        className="sw-bottom-nav no-print"
        style={{
          display: 'none',
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 'var(--z-sticky)',
          height: 'calc(var(--bottom-nav-height) + env(safe-area-inset-bottom))',
          paddingBottom: 'env(safe-area-inset-bottom)',
          background: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-subtle)',
          gridTemplateColumns: 'repeat(5, 1fr)',
          alignItems: 'center'
        }}
      >
        {[
          { to: '/app/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/app/transactions', label: 'Ledger', icon: CreditCard },
          { to: '/app/budgets', label: 'Budgets', icon: PieChart },
          { to: '/app/analytics', label: 'Charts', icon: BarChart3 }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.2rem',
                fontSize: '0.7rem',
                fontWeight: isActive ? 700 : 500,
                color: isActive ? 'var(--brand-primary)' : 'var(--text-muted)',
                minHeight: 48
              })}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          style={{
            border: 'none',
            background: 'transparent',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.2rem',
            fontSize: '0.7rem',
            fontWeight: 600,
            color: 'var(--text-muted)',
            minHeight: 48,
            cursor: 'pointer'
          }}
        >
          <Menu size={19} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Full Drawer */}
      {mobileMenuOpen && (
        <div className="sw-drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setMobileMenuOpen(false); }}>
          <aside className="sw-drawer" aria-label="All workspace sections">
            <div className="sw-dialog-header">
              <BrandLogo size={28} />
              <button type="button" className="sw-btn sw-btn-ghost sw-btn-icon" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="sw-dialog-body" style={{ display: 'grid', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <Button size="sm" leftIcon={<Plus size={14} />} onClick={() => { setMobileMenuOpen(false); openQuickTx('expense'); }}>
                  Expense
                </Button>
                <Button size="sm" variant="secondary" leftIcon={<Plus size={14} />} onClick={() => { setMobileMenuOpen(false); openQuickTx('income'); }}>
                  Income
                </Button>
              </div>
              {NAV_GROUPS.map((group) => (
                <div key={group.label}>
                  <div className="t-label" style={{ marginBottom: '0.35rem' }}>{group.label}</div>
                  <div style={{ display: 'grid', gap: '0.2rem' }}>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          style={({ isActive }) => ({
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.65rem',
                            padding: '0.65rem 0.75rem',
                            borderRadius: 'var(--radius-md)',
                            fontWeight: isActive ? 700 : 500,
                            background: isActive ? 'var(--brand-primary-soft)' : 'transparent',
                            color: isActive ? 'var(--brand-primary)' : 'var(--text-primary)'
                          })}
                        >
                          <Icon size={17} aria-hidden="true" />
                          <span>{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              ))}
              {isAdminUser && (
                <NavLink to="/admin" className="sw-btn sw-btn-outline">
                  <ShieldCheck size={16} aria-hidden="true" /> Admin Console
                </NavLink>
              )}
            </div>
          </aside>
        </div>
      )}

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onOpenNewExpense={() => openQuickTx('expense')}
        onOpenNewIncome={() => openQuickTx('income')}
      />

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        initialType={txModalType}
      />

      <style>{`
        @media (max-width: 960px) {
          .sw-app-sidebar { display: none !important; }
          .sw-mobile-only { display: inline-flex !important; }
          .sw-bottom-nav { display: grid !important; }
        }
        @media (max-width: 560px) {
          .sw-hide-xs { display: none !important; }
        }
        @media (max-width: 720px) {
          .sw-hide-sm { display: none !important; }
        }
      `}</style>
    </div>
  );
}
