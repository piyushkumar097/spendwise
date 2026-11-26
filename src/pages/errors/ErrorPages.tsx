import { Link } from 'react-router-dom';
import { AlertTriangle, Lock, Wrench } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/DataDisplay';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';

export function NotFoundPage() {
  useDocumentMeta({ title: '404 Page Not Found — SpendWise', description: 'The requested page could not be found.', noindex: true });
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: 'var(--bg-canvas)' }}>
      <Card padding="2rem" style={{ maxWidth: 460, width: '100%', textAlign: 'center', display: 'grid', gap: '0.85rem', justifyItems: 'center' }}>
        <BrandLogo size={36} />
        <span className="sw-badge sw-badge-warning t-money">404</span>
        <h1 className="t-page">Page not found</h1>
        <p className="t-secondary">The page you requested does not exist or may have moved.</p>
        <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.5rem' }}>
          <Link to="/" className="sw-btn sw-btn-primary">Return Home</Link>
          <Link to="/app/dashboard" className="sw-btn sw-btn-outline">Open App</Link>
        </div>
      </Card>
    </div>
  );
}

export function ForbiddenPage() {
  useDocumentMeta({ title: '403 Access Forbidden — SpendWise', description: 'You are not authorized to access this resource.', noindex: true });
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: 'var(--bg-canvas)' }}>
      <Card padding="2rem" style={{ maxWidth: 460, width: '100%', textAlign: 'center', display: 'grid', gap: '0.85rem', justifyItems: 'center' }}>
        <Lock size={28} className="text-danger" aria-hidden="true" />
        <span className="sw-badge sw-badge-danger t-money">403</span>
        <h1 className="t-page">Access Forbidden</h1>
        <p className="t-secondary">You do not have permission to view this area.</p>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <Link to="/" className="sw-btn sw-btn-outline">Home</Link>
          <Link to="/app/dashboard" className="sw-btn sw-btn-primary">Workspace</Link>
        </div>
      </Card>
    </div>
  );
}

export function ServerErrorPage({ message, onReset }: { message?: string; onReset?: () => void }) {
  useDocumentMeta({ title: '500 Unexpected Error — SpendWise', description: 'Something went wrong while rendering SpendWise.', noindex: true });
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: 'var(--bg-canvas)' }}>
      <Card padding="2rem" style={{ maxWidth: 480, width: '100%', textAlign: 'center', display: 'grid', gap: '0.85rem', justifyItems: 'center' }}>
        <AlertTriangle size={28} className="text-danger" aria-hidden="true" />
        <span className="sw-badge sw-badge-danger t-money">500</span>
        <h1 className="t-page">Something went wrong</h1>
        <p className="t-secondary">{message || 'An unexpected application error occurred. Your cloud-saved financial data remains safe.'}</p>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <Button onClick={onReset || (() => window.location.reload())}>Reload Application</Button>
          <a href="/" className="sw-btn sw-btn-outline">Return Home</a>
        </div>
      </Card>
    </div>
  );
}

export function MaintenancePage() {
  useDocumentMeta({ title: 'Scheduled Maintenance — SpendWise', description: 'SpendWise is undergoing scheduled maintenance.', noindex: true });
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: 'var(--bg-canvas)' }}>
      <Card padding="2rem" style={{ maxWidth: 480, width: '100%', textAlign: 'center', display: 'grid', gap: '0.85rem', justifyItems: 'center' }}>
        <Wrench size={28} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
        <BrandLogo size={32} />
        <h1 className="t-page">Scheduled Maintenance</h1>
        <p className="t-secondary">
          SpendWise is temporarily in maintenance mode while updates are applied. Please check back shortly.
        </p>
        <Link to="/admin" className="t-caption" style={{ color: 'var(--brand-secondary)' }}>Admin Access</Link>
      </Card>
    </div>
  );
}
