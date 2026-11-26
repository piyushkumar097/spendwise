export function BrandLogo({ size = 32, showText = true, subtitle }: { size?: number; showText?: boolean; subtitle?: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
      <span
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          borderRadius: Math.max(8, Math.round(size * 0.28)),
          background: 'linear-gradient(135deg, var(--brand-primary), var(--brand-primary-hover))',
          color: 'var(--on-brand-primary)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: 'var(--shadow-xs)'
        }}
      >
        <svg viewBox="0 0 24 24" width={Math.round(size * 0.56)} height={Math.round(size * 0.56)} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
          <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
          <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
        </svg>
      </span>
      {showText && (
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: size > 34 ? '1.15rem' : '1rem',
              letterSpacing: '-0.025em',
              lineHeight: 1.15,
              color: 'var(--text-primary)'
            }}
          >
            SpendWise
          </span>
          {subtitle && (
            <span className="t-caption" style={{ fontSize: '0.7rem', lineHeight: 1.2 }}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
