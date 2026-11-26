import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, RefreshCw, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from './Button';

export interface ToastPayload {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'error' | 'warning' | 'info';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastPayload, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue>({ pushToast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastPayload[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (payload: Omit<ToastPayload, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...payload, id }]);
      window.setTimeout(() => dismiss(id), payload.actionLabel ? 6000 : 4000);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        className="sw-toast-stack"
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        style={{
          position: 'fixed',
          bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          right: 'max(1.25rem, env(safe-area-inset-right))',
          zIndex: 'var(--z-toast)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          maxWidth: 'min(390px, calc(100vw - 2rem))',
          pointerEvents: 'none'
        }}
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const variant = toast.variant || 'info';
            const Icon =
              variant === 'success'
                ? CheckCircle2
                : variant === 'error'
                  ? XCircle
                  : variant === 'warning'
                    ? AlertTriangle
                    : Info;
            const accent =
              variant === 'success'
                ? 'var(--color-success)'
                : variant === 'error'
                  ? 'var(--color-danger)'
                  : variant === 'warning'
                    ? 'var(--color-warning)'
                    : 'var(--color-info)';

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                style={{
                  pointerEvents: 'auto',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderLeft: `4px solid ${accent}`,
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  padding: '0.75rem 0.9rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.65rem'
                }}
              >
                <Icon size={18} style={{ color: accent, flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>{toast.title}</div>
                  {toast.description && (
                    <div className="t-caption" style={{ marginTop: '0.15rem' }}>
                      {toast.description}
                    </div>
                  )}
                  {toast.actionLabel && toast.onAction && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.onAction?.();
                        dismiss(toast.id);
                      }}
                      style={{
                        marginTop: '0.35rem',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--brand-primary)',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      {toast.actionLabel}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => dismiss(toast.id)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'inline-flex'
                  }}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '2.75rem 1.25rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.65rem'
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: 48,
          height: 48,
          borderRadius: 'var(--radius-lg)',
          background: 'var(--brand-primary-soft)',
          color: 'var(--brand-primary)',
          display: 'grid',
          placeItems: 'center'
        }}
      >
        {icon}
      </div>
      <h3 className="t-card">{title}</h3>
      <p className="t-secondary" style={{ maxWidth: '42ch' }}>
        {description}
      </p>
      {action && <div style={{ marginTop: '0.5rem' }}>{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="sw-card"
      style={{
        padding: '1.5rem',
        borderColor: 'var(--color-danger-border)',
        background: 'var(--color-danger-soft)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.85rem',
        flexWrap: 'wrap'
      }}
    >
      <AlertTriangle size={20} style={{ color: 'var(--color-danger)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
      <div style={{ flex: 1, minWidth: 200 }}>
        <div className="t-card text-danger">{title}</div>
        <p className="t-secondary" style={{ marginTop: '0.25rem' }}>{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ height = 20, width = '100%', radius }: { height?: number | string; width?: number | string; radius?: string }) {
  return (
    <div
      aria-hidden="true"
      className="sw-skeleton"
      style={{ height, width, borderRadius: radius }}
    />
  );
}
