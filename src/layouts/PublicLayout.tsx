import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowRight, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useSystemSettings } from '../context/SystemContext';
import { STORAGE_KEYS } from '../lib/constants';

export function PublicLayout() {
  const { theme, toggleTheme } = useTheme();
  const { status } = useAuth();
  const { settings } = useSystemSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.COOKIE_NOTICE) === 'acknowledged';
    } catch {
      return false;
    }
  });

  const acknowledgeStorageNotice = () => {
    setNoticeDismissed(true);
    try {
      window.localStorage.setItem(STORAGE_KEYS.COOKIE_NOTICE, 'acknowledged');
    } catch {
      // ignore
    }
  };

  const navItems = [
    { to: '/features', label: 'Features' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/security', label: 'Security' },
    { to: '/about', label: 'About' },
    { to: '/faq', label: 'FAQ' },
    { to: '/contact', label: 'Contact' }
  ];

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: 'var(--bg-canvas)' }}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {settings.announcement?.enabled && settings.announcement.message && (
        <div
          role="status"
          style={{
            background:
              settings.announcement.variant === 'warning'
                ? 'var(--color-warning-soft)'
                : settings.announcement.variant === 'success'
                  ? 'var(--color-success-soft)'
                  : 'var(--color-info-soft)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '0.55rem 1rem',
            textAlign: 'center',
            fontSize: '0.84rem',
            fontWeight: 500
          }}
        >
          <strong>{settings.announcement.title}</strong> {settings.announcement.message}
        </div>
      )}

      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 'var(--z-sticky)',
          background: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border-subtle)'
        }}
      >
        <div
          className="container"
          style={{
            height: 68,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}
        >
          <Link to="/" aria-label="SpendWise home">
            <BrandLogo size={34} />
          </Link>

          <nav className="pub-desktop-nav" aria-label="Public navigation" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                style={({ isActive }) => ({
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.875rem',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? 'var(--brand-primary)' : 'var(--text-secondary)',
                  background: isActive ? 'var(--brand-primary-soft)' : 'transparent'
                })}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </Button>

            <div className="pub-desktop-ctas" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {status === 'authenticated' ? (
                <Link to="/app/dashboard" className="sw-btn sw-btn-primary sw-btn-sm">
                  Open Workspace <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link to="/login" className="sw-btn sw-btn-ghost sw-btn-sm">
                    Sign in
                  </Link>
                  <Link to="/register" className="sw-btn sw-btn-primary sw-btn-sm">
                    Get Started
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className="sw-btn sw-btn-ghost sw-btn-icon pub-mobile-menu-btn"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              style={{ display: 'none' }}
            >
              {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            className="container pub-mobile-drawer"
            style={{
              paddingBlock: '0.75rem 1.25rem',
              borderTop: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem'
            }}
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                style={({ isActive }) => ({
                  padding: '0.7rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 600,
                  color: isActive ? 'var(--brand-primary)' : 'var(--text-primary)',
                  background: isActive ? 'var(--brand-primary-soft)' : 'transparent'
                })}
              >
                {item.label}
              </NavLink>
            ))}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.5rem' }}>
              {status === 'authenticated' ? (
                <Link
                  to="/app/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="sw-btn sw-btn-primary"
                  style={{ gridColumn: '1 / -1' }}
                >
                  Open Workspace
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="sw-btn sw-btn-outline">
                    Sign in
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="sw-btn sw-btn-primary">
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer
        style={{
          background: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-subtle)',
          paddingBlock: '3.5rem 2rem',
          marginTop: '4rem'
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
              gap: '2rem',
              marginBottom: '2.5rem'
            }}
          >
            <div style={{ gridColumn: 'span 1' }}>
              <BrandLogo size={30} />
              <p className="t-secondary" style={{ marginTop: '0.85rem', fontSize: '0.85rem', maxWidth: '30ch' }}>
                {settings.siteDescription}
              </p>
              <div className="t-caption" style={{ marginTop: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <ShieldCheck size={14} className="text-success" aria-hidden="true" />
                <span>Row-level isolated personal finance</span>
              </div>
            </div>

            <div>
              <h3 className="t-label" style={{ marginBottom: '0.85rem' }}>Product</h3>
              <ul style={{ listStyle: 'none', display: 'grid', gap: '0.5rem', fontSize: '0.875rem' }}>
                <li><Link to="/features" className="text-secondary">Features</Link></li>
                <li><Link to="/pricing" className="text-secondary">Pricing</Link></li>
                <li><Link to="/security" className="text-secondary">Security</Link></li>
                <li><Link to="/about" className="text-secondary">About SpendWise</Link></li>
                <li><Link to="/faq" className="text-secondary">FAQ</Link></li>
                <li><Link to="/contact" className="text-secondary">Contact &amp; Support</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="t-label" style={{ marginBottom: '0.85rem' }}>Account</h3>
              <ul style={{ listStyle: 'none', display: 'grid', gap: '0.5rem', fontSize: '0.875rem' }}>
                <li><Link to="/register" className="text-secondary">Create Free Account</Link></li>
                <li><Link to="/login" className="text-secondary">Sign In</Link></li>
                <li><Link to="/forgot-password" className="text-secondary">Reset Password</Link></li>
                <li><Link to="/app/dashboard" className="text-secondary">Dashboard</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="t-label" style={{ marginBottom: '0.85rem' }}>Legal &amp; Compliance</h3>
              <ul style={{ listStyle: 'none', display: 'grid', gap: '0.5rem', fontSize: '0.875rem' }}>
                <li><Link to="/privacy-policy" className="text-secondary">Privacy Policy</Link></li>
                <li><Link to="/terms-of-service" className="text-secondary">Terms of Service</Link></li>
                <li><Link to="/financial-disclaimer" className="text-secondary">Financial Disclaimer</Link></li>
                <li><Link to="/cookie-policy" className="text-secondary">Cookie Policy</Link></li>
                <li><Link to="/data-deletion" className="text-secondary">Data Deletion</Link></li>
                <li><Link to="/acceptable-use-policy" className="text-secondary">Acceptable Use</Link></li>
                <li><Link to="/disclaimer" className="text-secondary">General Disclaimer</Link></li>
                <li><Link to="/refund-policy" className="text-secondary">Refund Policy</Link></li>
              </ul>
            </div>
          </div>

          <div
            style={{
              paddingTop: '1.5rem',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <span className="t-caption">
              © {new Date().getFullYear()} {settings.siteName}. Organizational personal finance software — not a bank or financial adviser.
            </span>
            <span className="t-caption">Support: {settings.supportEmail}</span>
          </div>
        </div>
      </footer>

      {!noticeDismissed && (
        <aside
          aria-label="Essential storage notice"
          style={{
            position: 'fixed',
            bottom: 'max(1rem, env(safe-area-inset-bottom))',
            left: 'max(1rem, env(safe-area-inset-left))',
            zIndex: 'var(--z-sticky)',
            maxWidth: 'min(420px, calc(100vw - 2rem))',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)',
            padding: '0.9rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem'
          }}
        >
          <p className="t-caption" style={{ flex: 1, color: 'var(--text-secondary)' }}>
            SpendWise uses strictly necessary browser storage for sign-in sessions and theme preference. No advertising cookies are used.{' '}
            <Link to="/cookie-policy" style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
              Learn more
            </Link>
          </p>
          <Button size="sm" variant="outline" onClick={acknowledgeStorageNotice}>
            Got it
          </Button>
        </aside>
      )}

      <style>{`
        @media (max-width: 900px) {
          .pub-desktop-nav, .pub-desktop-ctas { display: none !important; }
          .pub-mobile-menu-btn { display: inline-flex !important; }
        }
      `}</style>
    </div>
  );
}
