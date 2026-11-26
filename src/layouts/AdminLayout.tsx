import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Badge } from '../components/ui/DataDisplay';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'User Management', icon: Users, end: false },
  { to: '/admin/roles', label: 'Roles & Permissions', icon: Lock, end: false },
  { to: '/admin/settings', label: 'Platform Config', icon: Settings, end: false },
  { to: '/admin/monitoring', label: 'System Monitoring', icon: Activity, end: false },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: History, end: false }
];

export function AdminLayout() {
  const { user, role, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', background: 'var(--bg-canvas)' }}>
      <aside
        className="sw-admin-sidebar"
        aria-label="Admin console navigation"
        style={{
          width: 264,
          flexShrink: 0,
          background: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          position: 'sticky',
          top: 0,
          height: '100dvh'
        }}
      >
        <div style={{ padding: '1rem 1.15rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link to="/admin">
            <BrandLogo size={30} subtitle="Admin Control Center" />
          </Link>
        </div>

        <nav style={{ flex: 1, padding: '0.9rem 0.65rem', display: 'grid', gap: '0.2rem', alignContent: 'start' }}>
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.875rem',
                  fontWeight: isActive ? 700 : 500,
                  background: isActive ? 'var(--brand-secondary-soft)' : 'transparent',
                  color: isActive ? 'var(--brand-secondary)' : 'var(--text-secondary)'
                })}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div style={{ padding: '0.9rem', borderTop: '1px solid var(--border-subtle)', display: 'grid', gap: '0.5rem' }}>
          <Link to="/app/dashboard" className="sw-btn sw-btn-outline sw-btn-sm">
            <ArrowLeft size={14} aria-hidden="true" /> User Workspace
          </Link>
          <Button variant="ghost" size="sm" leftIcon={<LogOut size={14} />} onClick={() => void signOut('local')}>
            Sign Out
          </Button>
        </div>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header
          style={{
            height: 64,
            background: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-subtle)',
            paddingInline: 'clamp(1rem, 2.5vw, 1.5rem)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            position: 'sticky',
            top: 0,
            zIndex: 'var(--z-sticky)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="sw-btn sw-btn-ghost sw-btn-icon sw-admin-mobile-btn"
              aria-label="Open admin menu"
              onClick={() => setMobileOpen(true)}
              style={{ display: 'none' }}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <Badge variant="info"><ShieldCheck size={13} aria-hidden="true" /> {role}</Badge>
            <span className="t-caption">{user?.email}</span>
          </div>

          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </Button>
        </header>

        <main style={{ flex: 1, padding: 'clamp(1rem, 2.5vw, 1.75rem)', maxWidth: 1360, width: '100%', marginInline: 'auto' }}>
          <Outlet />
        </main>
      </div>

      {mobileOpen && (
        <div className="sw-drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setMobileOpen(false); }}>
          <aside className="sw-drawer">
            <div className="sw-dialog-header">
              <BrandLogo size={28} subtitle="Admin Console" />
              <button type="button" className="sw-btn sw-btn-ghost sw-btn-icon" aria-label="Close" onClick={() => setMobileOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="sw-dialog-body" style={{ display: 'grid', gap: '0.35rem', alignContent: 'start' }}>
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                      padding: '0.7rem',
                      borderRadius: 'var(--radius-md)',
                      fontWeight: isActive ? 700 : 500,
                      background: isActive ? 'var(--brand-secondary-soft)' : 'transparent',
                      color: isActive ? 'var(--brand-secondary)' : 'var(--text-primary)'
                    })}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              <Link to="/app/dashboard" className="sw-btn sw-btn-outline" style={{ marginTop: '1rem' }}>
                Back to User Workspace
              </Link>
            </div>
          </aside>
        </div>
      )}

      <style>{`
        @media (max-width: 960px) {
          .sw-admin-sidebar { display: none !important; }
          .sw-admin-mobile-btn { display: inline-flex !important; }
        }
      `}</style>
    </div>
  );
}
