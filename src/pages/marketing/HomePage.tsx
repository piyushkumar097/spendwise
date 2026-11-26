import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Lock,
  PieChart,
  Receipt,
  Repeat,
  Shield,
  Smartphone,
  Target,
  Wallet
} from 'lucide-react';
import { motion } from 'motion/react';
import { Badge, Card, ProgressBar } from '../../components/ui/DataDisplay';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useAuth } from '../../context/AuthContext';

const PREVIEW_TABS = [
  { id: 'overview', label: 'Snapshot' },
  { id: 'budgets', label: 'Budget Caps' },
  { id: 'analytics', label: 'Category Split' }
] as const;

const FAQ_ITEMS = [
  {
    q: 'Does SpendWise start with fake balances or sample transactions?',
    a: 'No. Every newly registered account starts with strict zero-data defaults. You only see transactions, budgets, and goals that you explicitly record or import.'
  },
  {
    q: 'How is my financial data isolated from other users?',
    a: 'SpendWise stores user records inside Supabase PostgreSQL protected by Row Level Security (RLS) policies scoped directly to your authenticated user ID.'
  },
  {
    q: 'Can I use SpendWise for both student allowances and salaried finances?',
    a: 'Yes. Toggle Student Mode anytime to unlock tailored academic categories and Pocket Money vs. Spending tracking, or switch to standard professional categories and multi-account ledgers.'
  },
  {
    q: 'Can I export or delete my data?',
    a: 'Yes. You can export your entire ledger as UTF-8 CSV (with Excel compatibility) or full JSON anytime, and initiate self-service account deletion from Security Settings.'
  }
];

export function HomePage() {
  useDocumentMeta({
    title: 'SpendWise — Personal Finance, Budgeting & Financial Clarity',
    description:
      'Track daily expenses, organize income streams, plan monthly and category budgets, manage goals, and inspect real analytics with SpendWise.',
    canonicalPath: '/'
  });

  const { status } = useAuth();
  const [previewTab, setPreviewTab] = useState<'overview' | 'budgets' | 'analytics'>('overview');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const primaryCtaTo = status === 'authenticated' ? '/app/dashboard' : '/register';
  const primaryCtaLabel = status === 'authenticated' ? 'Open Workspace' : 'Get Started Free';

  return (
    <div>
      {/* 1. Hero Section */}
      <section style={{ paddingBlock: 'clamp(3rem, 7vw, 5.5rem) clamp(2.5rem, 5vw, 4rem)' }}>
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={{ maxWidth: 820, marginInline: 'auto', textAlign: 'center' }}
          >
            <Badge variant="brand">Personal Finance Workspace · Zero-Data Defaults</Badge>
            <h1 className="t-display" style={{ marginTop: '1.15rem', color: 'var(--text-primary)' }}>
              Every rupee, budget cap, and goal — in one calm ledger.
            </h1>
            <p className="t-body text-secondary" style={{ marginTop: '1.15rem', fontSize: '1.08rem', maxWidth: '60ch', marginInline: 'auto' }}>
              SpendWise replaces cluttered spreadsheets and intimidating accounting jargon with crisp daily tracking,
              real-time budget variance alerts, recurring schedules, and clear visual analytics.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap', marginTop: '1.85rem' }}>
              <Link to={primaryCtaTo} className="sw-btn sw-btn-primary sw-btn-lg">
                <span>{primaryCtaLabel}</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/features" className="sw-btn sw-btn-outline sw-btn-lg">
                Explore Features
              </Link>
            </div>
            <p className="t-caption" style={{ marginTop: '0.9rem' }}>
              Email &amp; Google sign-in · Private row-level isolation · Multi-currency support
            </p>
          </motion.div>

          {/* 2. Interactive Product Preview (Clearly Labeled Illustrative Sample) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            style={{ marginTop: '3rem' }}
          >
            <Card elevated padding="0" style={{ overflow: 'hidden' }}>
              <div
                style={{
                  padding: '0.85rem 1.25rem',
                  background: 'var(--bg-subtle)',
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--color-danger)' }} aria-hidden="true" />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--color-warning)' }} aria-hidden="true" />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--color-success)' }} aria-hidden="true" />
                  <span className="t-caption" style={{ marginLeft: '0.4rem', fontWeight: 600 }}>
                    Interactive Workspace Preview (Illustrative sample data — real accounts start at zero)
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }} role="tablist" aria-label="Product preview views">
                  {PREVIEW_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={previewTab === t.id}
                      onClick={() => setPreviewTab(t.id)}
                      className={`sw-btn sw-btn-sm ${previewTab === t.id ? 'sw-btn-primary' : 'sw-btn-ghost'}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ padding: 'clamp(1rem, 3vw, 1.75rem)' }}>
                {previewTab === 'overview' && (
                  <div style={{ display: 'grid', gap: '1.25rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '1rem' }}>
                      <div className="sw-card" style={{ padding: '1rem' }}>
                        <span className="t-label">Monthly Income</span>
                        <div className="t-money text-success" style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.35rem' }}>₹42,500.00</div>
                        <span className="t-caption">Salary &amp; Freelance</span>
                      </div>
                      <div className="sw-card" style={{ padding: '1rem' }}>
                        <span className="t-label">Planned Budget</span>
                        <div className="t-money" style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.35rem', color: 'var(--brand-secondary)' }}>₹25,000.00</div>
                        <span className="t-caption">Monthly spending cap</span>
                      </div>
                      <div className="sw-card" style={{ padding: '1rem' }}>
                        <span className="t-label">Money Spent</span>
                        <div className="t-money text-warning" style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.35rem' }}>₹16,840.00</div>
                        <span className="t-caption">24 recorded expenses</span>
                      </div>
                      <div className="sw-card" style={{ padding: '1rem' }}>
                        <span className="t-label">Remaining Budget</span>
                        <div className="t-money text-success" style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.35rem' }}>₹8,160.00</div>
                        <span className="t-caption">67% of ceiling utilized</span>
                      </div>
                    </div>
                    <div className="sw-card" style={{ padding: '1.1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span className="t-card">Monthly Budget Execution</span>
                        <Badge variant="success">Safe · 67% Used</Badge>
                      </div>
                      <ProgressBar value={67} max={100} status="safe" label="Sample monthly budget execution" />
                    </div>
                  </div>
                )}

                {previewTab === 'budgets' && (
                  <div style={{ display: 'grid', gap: '0.9rem' }}>
                    {[
                      { cat: 'Food & Dining', cap: '₹6,000.00', spent: '₹4,920.00', pct: 82, status: 'warning' as const },
                      { cat: 'Transportation', cap: '₹2,500.00', spent: '₹1,450.00', pct: 58, status: 'safe' as const },
                      { cat: 'Books & Learning', cap: '₹3,000.00', spent: '₹1,800.00', pct: 60, status: 'safe' as const }
                    ].map((row) => (
                      <div key={row.cat} className="sw-card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.45rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <span style={{ fontWeight: 600 }}>{row.cat}</span>
                          <span className="t-money t-secondary">
                            {row.spent} / {row.cap} ({row.pct}%)
                          </span>
                        </div>
                        <ProgressBar value={row.pct} max={100} status={row.status} label={`${row.cat} cap`} />
                      </div>
                    ))}
                  </div>
                )}

                {previewTab === 'analytics' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem' }}>
                    <div className="sw-card" style={{ padding: '1.1rem' }}>
                      <div className="t-label">Top Category</div>
                      <div className="t-section" style={{ marginTop: '0.35rem' }}>Food &amp; Dining</div>
                      <p className="t-secondary" style={{ marginTop: '0.25rem' }}>29.2% of monthly outflow across 11 entries</p>
                    </div>
                    <div className="sw-card" style={{ padding: '1.1rem' }}>
                      <div className="t-label">Savings Rate</div>
                      <div className="t-section t-money text-success" style={{ marginTop: '0.35rem' }}>60%</div>
                      <p className="t-secondary" style={{ marginTop: '0.25rem' }}>Net positive monthly cashflow before goal transfers</p>
                    </div>
                    <div className="sw-card" style={{ padding: '1.1rem' }}>
                      <div className="t-label">Emergency Fund Goal</div>
                      <div className="t-section t-money" style={{ marginTop: '0.35rem' }}>₹45,000 / ₹60,000</div>
                      <div style={{ marginTop: '0.55rem' }}>
                        <ProgressBar value={75} max={100} status="brand" label="Sample emergency fund progress" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* 3. Feature Showcase */}
      <section style={{ paddingBlock: '3.5rem', background: 'var(--bg-surface)', borderBlock: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div style={{ maxWidth: 640, marginBottom: '2.25rem' }}>
            <span className="t-label">Core Capabilities</span>
            <h2 className="t-page" style={{ marginTop: '0.45rem' }}>
              Designed for daily financial discipline, not complexity.
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1.25rem' }}>
            {[
              { icon: Receipt, title: 'Daily Expense & Income Ledger', desc: 'Log cash, UPI, card, or bank entries in seconds with 1-tap presets, merchant tags, optional receipts, and bulk CSV import/export.' },
              { icon: Target, title: 'Budget vs Actual Variance', desc: 'Separate monthly, weekly, annual, and category caps from cash balances — with 80% warning and 100% exceedance banners.' },
              { icon: BarChart3, title: 'Interactive Visual Analytics', desc: 'Category breakdowns, 6-month spending trends, cashflow bars, savings rates, and accessible data-table fallbacks.' },
              { icon: Repeat, title: 'Recurring Schedules', desc: 'Automate rent, subscriptions, stipends, and salary entries on daily, weekly, monthly, or custom schedules without duplicate entries.' },
              { icon: Wallet, title: 'Multi-Account & Goal Tracking', desc: 'Track cash wallets, bank accounts, UPI balances, and dedicated savings goals with deadline milestones.' },
              { icon: Smartphone, title: 'Installable Mobile PWA', desc: 'Dedicated mobile bottom navigation, responsive cards, keyboard command palette (Ctrl+K), and light/dark theme parity.' }
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} interactive padding="1.35rem">
                  <div
                    aria-hidden="true"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--brand-primary-soft)',
                      color: 'var(--brand-primary)',
                      display: 'grid',
                      placeItems: 'center',
                      marginBottom: '0.9rem'
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className="t-card">{feat.title}</h3>
                  <p className="t-secondary" style={{ marginTop: '0.45rem' }}>{feat.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. How SpendWise Works */}
      <section style={{ paddingBlock: '4rem' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 600, marginInline: 'auto', marginBottom: '2.5rem' }}>
            <span className="t-label">Workflow</span>
            <h2 className="t-page" style={{ marginTop: '0.45rem' }}>Up and running in under two minutes</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '1.25rem' }}>
            {[
              { step: '01', title: 'Create your private account', desc: 'Sign up with email verification or Google OAuth and configure your currency, region, and student or professional mode.' },
              { step: '02', title: 'Define budgets & accounts', desc: 'Set monthly spending ceilings, category limits, accounts, and savings targets — starting from a clean zero-data slate.' },
              { step: '03', title: 'Log daily & spot trends', desc: 'Record expenses in seconds, receive automatic threshold warnings, and export printable reports whenever you need them.' }
            ].map((item) => (
              <Card key={item.step} padding="1.5rem">
                <span className="t-money" style={{ color: 'var(--brand-primary)', fontWeight: 700, fontSize: '0.85rem' }}>
                  STEP {item.step}
                </span>
                <h3 className="t-card" style={{ marginTop: '0.5rem' }}>{item.title}</h3>
                <p className="t-secondary" style={{ marginTop: '0.45rem' }}>{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Expense, Budget & Analytics Deep-Dive Highlights */}
      <section style={{ paddingBlock: '3rem', background: 'var(--bg-surface)', borderBlock: '1px solid var(--border-subtle)' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem' }}>
          <Card padding="1.5rem">
            <PieChart size={22} style={{ color: 'var(--brand-primary)', marginBottom: '0.75rem' }} aria-hidden="true" />
            <h3 className="t-section">Exact Decimal Precision</h3>
            <p className="t-secondary" style={{ marginTop: '0.5rem' }}>
              SpendWise calculates money using exact minor-unit integer arithmetic and PostgreSQL NUMERIC columns, and never silently mixes distinct currencies in totals.
            </p>
          </Card>

          <Card padding="1.5rem">
            <Shield size={22} style={{ color: 'var(--brand-secondary)', marginBottom: '0.75rem' }} aria-hidden="true" />
            <h3 className="t-section">Privacy &amp; RLS Architecture</h3>
            <p className="t-secondary" style={{ marginTop: '0.5rem' }}>
              Your records never require linking live bank passwords. Every row is guarded by Supabase Auth and PostgreSQL Row Level Security policies tied to your user ID.
            </p>
            <Link to="/security" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.85rem', color: 'var(--brand-primary)', fontWeight: 600, fontSize: '0.875rem' }}>
              Read security architecture <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </Card>

          <Card padding="1.5rem">
            <Lock size={22} style={{ color: 'var(--brand-accent)', marginBottom: '0.75rem' }} aria-hidden="true" />
            <h3 className="t-section">Complete Portability</h3>
            <p className="t-secondary" style={{ marginTop: '0.5rem' }}>
              Import previous transactions from CSV with built-in duplicate detection, export UTF-8 BOM spreadsheets anytime, or remove your account permanently.
            </p>
          </Card>
        </div>
      </section>

      {/* 6. FAQ Accordion */}
      <section style={{ paddingBlock: '4rem' }}>
        <div className="container" style={{ maxWidth: 780 }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <span className="t-label">Questions</span>
            <h2 className="t-page" style={{ marginTop: '0.4rem' }}>Frequently asked questions</h2>
          </div>

          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q} padding="0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      padding: '1.1rem 1.25rem',
                      border: 'none',
                      background: 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontWeight: 600,
                      color: 'var(--text-primary)'
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      style={{
                        flexShrink: 0,
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease'
                      }}
                    />
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 1.25rem 1.1rem' }} className="t-secondary">
                      {item.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Final CTA */}
      <section style={{ paddingBottom: '2rem' }}>
        <div className="container">
          <Card elevated padding="clamp(1.75rem, 4vw, 3rem)" style={{ textAlign: 'center', borderColor: 'var(--brand-primary-border)' }}>
            <CheckCircle2 size={28} style={{ color: 'var(--brand-primary)', marginInline: 'auto', marginBottom: '0.75rem' }} aria-hidden="true" />
            <h2 className="t-page">Ready to bring clarity to your daily spending?</h2>
            <p className="t-secondary" style={{ maxWidth: '52ch', margin: '0.65rem auto 1.5rem' }}>
              Start free with zero pre-filled fake numbers, full CSV export, and real-time budget alerts.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to={primaryCtaTo} className="sw-btn sw-btn-primary sw-btn-lg">
                {primaryCtaLabel}
              </Link>
              <Link to="/pricing" className="sw-btn sw-btn-outline sw-btn-lg">
                View Plans
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
