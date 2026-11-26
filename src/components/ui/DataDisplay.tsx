import React from 'react';

export function Card({
  children,
  elevated = false,
  interactive = false,
  className = '',
  style,
  padding = '1.25rem'
}: {
  children: React.ReactNode;
  elevated?: boolean;
  interactive?: boolean;
  className?: string;
  style?: React.CSSProperties;
  padding?: string;
}) {
  return (
    <div
      className={[
        elevated ? 'sw-card-elevated' : 'sw-card',
        interactive ? 'sw-card-interactive' : '',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ padding, ...style }}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'neutral',
  className = ''
}: {
  children: React.ReactNode;
  variant?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';
  className?: string;
}) {
  const variantClass = variant === 'neutral' ? '' : `sw-badge-${variant}`;
  return <span className={`sw-badge ${variantClass} ${className}`}>{children}</span>;
}

export function ProgressBar({
  value,
  max = 100,
  status = 'brand',
  label,
  height = 10
}: {
  value: number;
  max?: number;
  status?: 'brand' | 'safe' | 'warning' | 'danger';
  label: string;
  height?: number;
}) {
  const pct = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0;
  const fillColor =
    status === 'danger'
      ? 'var(--color-danger)'
      : status === 'warning'
        ? 'var(--color-warning)'
        : status === 'safe'
          ? 'var(--color-success)'
          : 'var(--brand-primary)';

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      style={{
        width: '100%',
        height,
        borderRadius: 'var(--radius-full)',
        background: 'var(--bg-subtle)',
        overflow: 'hidden',
        border: '1px solid var(--border-subtle)'
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: '100%',
          background: fillColor,
          borderRadius: 'var(--radius-full)',
          transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease'
        }}
      />
    </div>
  );
}

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
  icon?: React.ReactNode;
}

export function Tabs({
  items,
  activeId,
  onChange,
  ariaLabel = 'Section tabs'
}: {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      style={{
        display: 'flex',
        gap: '0.25rem',
        borderBottom: '1px solid var(--border-subtle)',
        overflowX: 'auto',
        scrollbarWidth: 'none'
      }}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              minHeight: 42,
              padding: '0.55rem 0.9rem',
              border: 'none',
              borderBottom: `2px solid ${active ? 'var(--brand-primary)' : 'transparent'}`,
              background: 'transparent',
              color: active ? 'var(--brand-primary)' : 'var(--text-secondary)',
              fontWeight: active ? 700 : 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="sw-badge" style={{ padding: '0.1rem 0.45rem', fontSize: '0.7rem' }}>
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        flexWrap: 'wrap',
        padding: '0.85rem 1rem',
        borderTop: '1px solid var(--border-subtle)'
      }}
    >
      <span className="t-caption">
        Showing <strong className="t-money">{start}–{end}</strong> of <strong className="t-money">{totalItems}</strong>
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <button
          type="button"
          className="sw-btn sw-btn-outline sw-btn-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <span className="t-caption t-money" style={{ paddingInline: '0.4rem' }}>
          {page} / {totalPages}
        </span>
        <button
          type="button"
          className="sw-btn sw-btn-outline sw-btn-sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
