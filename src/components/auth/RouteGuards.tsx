import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Lock, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSystemSettings } from '../../context/SystemContext';
import { Button } from '../ui/Button';
import { Card } from '../ui/DataDisplay';
import { BrandLogo } from '../ui/BrandLogo';
import type { AppRole } from '../../types/finance';

function AuthLoadingScreen({ message = 'Verifying your SpendWise session…' }: { message?: string }) {
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: 'var(--bg-canvas)' }}>
      <Card padding="2rem" style={{ maxWidth: 420, width: '100%', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
        <BrandLogo size={38} />
        <div role="status" className="t-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span
            aria-hidden="true"
            style={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              border: '2px solid var(--border-strong)',
              borderTopColor: 'var(--brand-primary)',
              animation: 'spin 0.75s linear infinite'
            }}
          />
          <span>{message}</span>
        </div>
      </Card>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function RequireAuth() {
  const { status, error, retryAuth, isPasswordRecovery, workspace } = useAuth();
  const { settings } = useSystemSettings();
  const location = useLocation();

  if (status === 'loading') return <AuthLoadingScreen />;

  if (status === 'error') {
    return (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: 'var(--bg-canvas)' }}>
        <Card padding="2rem" style={{ maxWidth: 460, width: '100%', display: 'grid', gap: '1rem' }}>
          <BrandLogo size={34} />
          <h1 className="t-section">Authentication connection issue</h1>
          <p className="t-secondary">{error || 'Unable to verify your session.'}</p>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button onClick={() => void retryAuth()}>Retry connection</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (isPasswordRecovery && location.pathname !== '/reset-password') {
    return <Navigate to="/reset-password" replace />;
  }

  if (settings.maintenanceMode && !location.pathname.startsWith('/admin')) {
    return <Navigate to="/maintenance" replace />;
  }

  if (!workspace.userPreferences.onboardingCompleted && location.pathname !== '/onboarding' && !location.pathname.startsWith('/admin')) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}

export function RequireAdminRole({ allowedRoles = ['super_admin', 'admin', 'support_agent', 'analyst'] }: { allowedRoles?: AppRole[] }) {
  const { status, user, role, normalizedSchemaActive, refreshRole } = useAuth();
  const [checkingRole, setCheckingRole] = useState(false);
  const location = useLocation();

  if (status === 'loading') return <AuthLoadingScreen message="Verifying administrative permissions…" />;
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!allowedRoles.includes(role)) {
    return (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1rem', background: 'var(--bg-canvas)' }}>
        <Card padding="clamp(1.25rem, 4vw, 2rem)" style={{ maxWidth: 540, width: '100%', display: 'grid', gap: '0.85rem', minWidth: 0 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-danger)', fontWeight: 700 }}>
            <Lock size={18} aria-hidden="true" />
            <span>403 · Administrative Access Restricted</span>
          </div>
          <h1 className="t-page">You do not have permission to view /admin</h1>
          <p className="t-secondary" style={{ minWidth: 0 }}>
            Administrative routes are verified server-side via <code>public.user_roles</code>. Signed in as{' '}
            <code>{user?.email || 'current user'}</code> with role <code>{role}</code>.
          </p>
          {!normalizedSchemaActive && (
            <p className="t-caption" style={{ color: 'var(--color-warning)', minWidth: 0 }}>
              The SaaS RBAC schema is not yet applied on the connected Supabase project. Apply{' '}
              <code>supabase/migrations/20261127000000_spendwise_saas_platform.sql</code> and{' '}
              <code>supabase/migrations/20261127000001_grant_owner_super_admin.sql</code> in the Supabase SQL Editor, and
              set <code>SUPABASE_SERVICE_ROLE_KEY</code> on the server.
            </p>
          )}
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            <Button
              variant="secondary"
              loading={checkingRole}
              leftIcon={<RefreshCw size={15} />}
              onClick={async () => {
                setCheckingRole(true);
                try {
                  await refreshRole();
                } finally {
                  setCheckingRole(false);
                }
              }}
            >
              Re-check Permissions
            </Button>
            <a href="/app/dashboard" className="sw-btn sw-btn-primary">Return to Workspace</a>
            <a href="/" className="sw-btn sw-btn-outline">Home</a>
          </div>
        </Card>
      </div>
    );
  }

  return <Outlet />;
}
