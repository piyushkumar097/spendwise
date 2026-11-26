import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Database,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  Wallet
} from 'lucide-react';
import { Badge, Card } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { useToast } from '../../components/ui/Feedback';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useAuth } from '../../context/AuthContext';
import { useSystemSettings } from '../../context/SystemContext';

export function FeaturesPage() {
  useDocumentMeta({
    title: 'Features — SpendWise',
    description: 'Explore SpendWise expense tracking, income categorization, budget variance planning, recurring automation, goals, and analytics.',
    canonicalPath: '/features'
  });

  const groups = [
    {
      title: 'Expense & Income Ledger',
      items: [
        'One-tap quick expense presets calibrated to your currency',
        'Standard, Student Mode, and fully customizable categories with icons and colors',
        'Dedicated income sources: Salary, Freelance, Business, Pocket Money, Investments, Scholarship, Gifts',
        'Optional receipt attachments stored in private per-user Supabase storage',
        'CSV export (UTF-8 BOM) and CSV import with validation and duplicate detection'
      ]
    },
    {
      title: 'Budgets, Goals & Recurring Rules',
      items: [
        'Monthly, weekly, annual, and custom budget periods with optional rollover',
        'Category-level caps with remaining balance and projected end-of-month spend',
        'Configurable warning (default 80%) and exceedance (100%) banners',
        'Savings goals with deadlines and contribution logs',
        'Duplicate-safe recurring income and expense generation'
      ]
    },
    {
      title: 'Analytics, Search & Controls',
      items: [
        'Chart.js visualizations with accessible keyboard data-table views',
        'Global Command Palette (Ctrl+K) across transactions, budgets, goals, and routes',
        'Customizable dashboard widgets (show/hide and reorder)',
        'Printable monthly and yearly reports formatted for clean PDF export',
        'Multi-currency awareness without silently blending incompatible currencies'
      ]
    }
  ];

  return (
    <div className="container" style={{ paddingBlock: '3rem' }}>
      <div style={{ maxWidth: 700, marginBottom: '2.5rem' }}>
        <Badge variant="brand">Platform Capabilities</Badge>
        <h1 className="t-display" style={{ marginTop: '0.85rem', fontSize: 'clamp(2rem, 4vw, 2.75rem)' }}>
          Everything required to run a disciplined personal budget.
        </h1>
        <p className="t-body text-secondary" style={{ marginTop: '0.85rem' }}>
          Built for students, freelancers, and working professionals who want reliable numbers without complexity.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '1.25rem' }}>
        {groups.map((g) => (
          <Card key={g.title} padding="1.5rem">
            <h2 className="t-section" style={{ marginBottom: '1rem' }}>{g.title}</h2>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '0.7rem' }}>
              {g.items.map((item) => (
                <li key={item} style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start' }}>
                  <Check size={16} style={{ color: 'var(--brand-primary)', marginTop: 3, flexShrink: 0 }} aria-hidden="true" />
                  <span className="t-secondary">{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function PricingPage() {
  useDocumentMeta({
    title: 'Pricing — SpendWise',
    description: 'SpendWise Starter is free to use. Preview upcoming Pro and Premium plan architecture.',
    canonicalPath: '/pricing'
  });

  const tiers = [
    {
      name: 'Starter',
      price: 'Free',
      status: 'Available Now',
      desc: 'Full personal finance workspace for daily expense tracking, budgets, goals, and analytics.',
      features: [
        'Unlimited expenses & income entries',
        'Monthly & category budgets with alerts',
        'Student Mode & Pocket Money tracking',
        'Multi-account balances & savings goals',
        'CSV export & CSV duplicate-checked import',
        'Installable PWA + Light & Dark themes'
      ],
      cta: { label: 'Start Free', to: '/register', active: true }
    },
    {
      name: 'Pro',
      price: 'Roadmap',
      status: 'Payments Not Enabled',
      desc: 'Prepared subscription tier for future extended cloud automation and tax-ready report packs.',
      features: [
        'Everything in Starter',
        'Extended receipt vault capacity',
        'Scheduled email digest summaries',
        'Multi-year historical comparison packs'
      ],
      cta: { label: 'Architecture Ready', to: '/contact', active: false }
    },
    {
      name: 'Premium',
      price: 'Roadmap',
      status: 'Payments Not Enabled',
      desc: 'Prepared tier for power households and advanced reporting workflows once billing is integrated.',
      features: [
        'Everything in Pro',
        'Shared household workspace permissions',
        'Priority support channel'
      ],
      cta: { label: 'Architecture Ready', to: '/contact', active: false }
    }
  ];

  return (
    <div className="container" style={{ paddingBlock: '3rem' }}>
      <div style={{ textAlign: 'center', maxWidth: 660, marginInline: 'auto', marginBottom: '2.5rem' }}>
        <Badge variant="brand">Transparent Pricing</Badge>
        <h1 className="t-display" style={{ marginTop: '0.85rem', fontSize: 'clamp(2rem, 4vw, 2.75rem)' }}>
          Free for personal budgeting today.
        </h1>
        <p className="t-body text-secondary" style={{ marginTop: '0.75rem' }}>
          All core SpendWise features are currently free. Paid Pro and Premium tiers are architected for future payment gateway integration and are not billed today.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))', gap: '1.25rem' }}>
        {tiers.map((tier) => (
          <Card key={tier.name} elevated={tier.cta.active} padding="1.5rem" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.25rem', borderColor: tier.cta.active ? 'var(--brand-primary-border)' : undefined }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <h2 className="t-section">{tier.name}</h2>
                <Badge variant={tier.cta.active ? 'success' : 'neutral'}>{tier.status}</Badge>
              </div>
              <div className="t-display t-money" style={{ fontSize: '2rem', marginTop: '0.85rem' }}>{tier.price}</div>
              <p className="t-secondary" style={{ marginTop: '0.5rem' }}>{tier.desc}</p>
              <ul style={{ listStyle: 'none', display: 'grid', gap: '0.6rem', marginTop: '1.25rem' }}>
                {tier.features.map((f) => (
                  <li key={f} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                    <Check size={16} style={{ color: 'var(--brand-primary)', marginTop: 3, flexShrink: 0 }} aria-hidden="true" />
                    <span className="t-secondary">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            {tier.cta.active ? (
              <Link to={tier.cta.to} className="sw-btn sw-btn-primary" style={{ width: '100%' }}>
                {tier.cta.label}
              </Link>
            ) : (
              <Link to="/contact" className="sw-btn sw-btn-outline" style={{ width: '100%' }}>
                Inquire About Roadmap
              </Link>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  useDocumentMeta({
    title: 'About — SpendWise',
    description: 'Learn why SpendWise was built and how it bridges everyday student and professional personal finance.',
    canonicalPath: '/about'
  });

  return (
    <div className="container" style={{ paddingBlock: '3rem', maxWidth: 880 }}>
      <Badge variant="brand">About SpendWise</Badge>
      <h1 className="t-display" style={{ marginTop: '0.85rem', fontSize: 'clamp(2rem, 4vw, 2.75rem)' }}>
        Personal finance clarity without corporate clutter.
      </h1>
      <p className="t-body text-secondary" style={{ marginTop: '1rem', fontSize: '1.05rem' }}>
        SpendWise began as Innovation Lab Project No. 32 with a focused mission: help students and young professionals notice daily micro-spending, compare real spending against planned monthly caps, and make confident financial decisions without intimidating accounting jargon.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '1.25rem', marginTop: '2.25rem' }}>
        <Card padding="1.35rem">
          <Wallet size={20} style={{ color: 'var(--brand-primary)', marginBottom: '0.6rem' }} aria-hidden="true" />
          <h2 className="t-card">Plain-Language Accounting</h2>
          <p className="t-secondary" style={{ marginTop: '0.35rem' }}>
            Clear separation between cash received, planned budget ceilings, and remaining allowance — including explicit negative balances when overspent.
          </p>
        </Card>
        <Card padding="1.35rem">
          <FileSpreadsheet size={20} style={{ color: 'var(--brand-secondary)', marginBottom: '0.6rem' }} aria-hidden="true" />
          <h2 className="t-card">User-Owned Portability</h2>
          <p className="t-secondary" style={{ marginTop: '0.35rem' }}>
            You control your records. Import legacy browser backups safely, export Excel-ready CSVs anytime, and request full account removal whenever you choose.
          </p>
        </Card>
        <Card padding="1.35rem">
          <Sparkles size={20} style={{ color: 'var(--brand-accent)', marginBottom: '0.6rem' }} aria-hidden="true" />
          <h2 className="t-card">Zero Fake Numbers</h2>
          <p className="t-secondary" style={{ marginTop: '0.35rem' }}>
            Every metric, chart, and insight in your workspace is computed strictly from your verified transactions.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function SecurityPage() {
  useDocumentMeta({
    title: 'Security & Privacy Architecture — SpendWise',
    description: 'How SpendWise protects accounts with Supabase Auth, PKCE, Row Level Security, and least-privilege controls.',
    canonicalPath: '/security'
  });

  return (
    <div className="container" style={{ paddingBlock: '3rem', maxWidth: 900 }}>
      <Badge variant="brand">Security Architecture</Badge>
      <h1 className="t-display" style={{ marginTop: '0.85rem', fontSize: 'clamp(2rem, 4vw, 2.75rem)' }}>
        Built on verifiable isolation and least privilege.
      </h1>
      <p className="t-body text-secondary" style={{ marginTop: '0.85rem' }}>
        We avoid vague marketing badges and instead document the exact security controls implemented in SpendWise today.
      </p>

      <div style={{ display: 'grid', gap: '1rem', marginTop: '2rem' }}>
        {[
          {
            icon: Database,
            title: 'PostgreSQL Row Level Security (RLS)',
            body: 'User financial records reside in Supabase PostgreSQL with RLS enabled and anonymous table access revoked. Queries execute under your authenticated JWT and are scoped to auth.uid().'
          },
          {
            icon: KeyRound,
            title: 'PKCE Authentication & No Client Secrets',
            body: 'Email/password and Google OAuth use Supabase Auth with PKCE flow. Passwords are never stored in browser localStorage, and service-role keys are restricted strictly to server-side functions.'
          },
          {
            icon: ShieldCheck,
            title: 'Server-Verified Administrative RBAC',
            body: 'Administrative operations verify the caller JWT on the server, check role assignments in user_roles, enforce per-action permissions, and record mutations in an audit log.'
          },
          {
            icon: Lock,
            title: 'Conservative Offline & Caching Policies',
            body: 'Our service worker caches static application shell assets while explicitly bypassing authenticated database APIs and configuration endpoints so private financial data is never cached inappropriately.'
          }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} padding="1.35rem" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'var(--brand-primary-soft)', color: 'var(--brand-primary)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Icon size={20} aria-hidden="true" />
              </div>
              <div>
                <h2 className="t-card">{item.title}</h2>
                <p className="t-secondary" style={{ marginTop: '0.35rem' }}>{item.body}</p>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function FaqPage() {
  useDocumentMeta({
    title: 'FAQ — SpendWise',
    description: 'Answers to common questions about SpendWise accounts, budgets, currencies, privacy, and data exports.',
    canonicalPath: '/faq'
  });

  const faqs = [
    { q: 'Is SpendWise a bank or investment platform?', a: 'No. SpendWise is a personal expense, income, budget, and goal tracking tool. It does not hold funds, execute payments, or provide financial advice.' },
    { q: 'Why does SpendWise ask to import existing browser data after sign-in?', a: 'Earlier versions of SpendWise stored data locally in your browser under spendwise_app_data_v1. On first sign-in, if unassigned local records exist, SpendWise lets you choose whether to copy them into your private cloud account.' },
    { q: 'Can I track multiple currencies?', a: 'Yes. SpendWise supports INR, USD, EUR, GBP, CAD, AUD, and JPY with locale-appropriate formatting (such as Indian lakh/crore grouping for INR) and isolates currency totals instead of mixing currencies blindly.' },
    { q: 'What happens if I exceed 80% or 100% of my budget?', a: 'SpendWise displays an amber warning banner at your warning threshold (default 80%), a red alert at 100%+, and records an in-app notification if alerts are enabled.' },
    { q: 'How do I delete my account and data?', a: 'Open Settings → Security inside your account to run self-service deletion, or review our Data Deletion Policy page for instructions.' }
  ];

  return (
    <div className="container" style={{ paddingBlock: '3rem', maxWidth: 800 }}>
      <Badge variant="brand">Help &amp; FAQ</Badge>
      <h1 className="t-display" style={{ marginTop: '0.85rem', fontSize: 'clamp(1.9rem, 4vw, 2.5rem)' }}>
        Frequently Asked Questions
      </h1>
      <div style={{ display: 'grid', gap: '1rem', marginTop: '2rem' }}>
        {faqs.map((item) => (
          <Card key={item.q} padding="1.25rem">
            <h2 className="t-card">{item.q}</h2>
            <p className="t-secondary" style={{ marginTop: '0.45rem' }}>{item.a}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  useDocumentMeta({
    title: 'Contact & Support — SpendWise',
    description: 'Reach the SpendWise support team or submit a support inquiry.',
    canonicalPath: '/contact'
  });

  const { status, supabase, user } = useAuth();
  const { settings } = useSystemSettings();
  const { pushToast } = useToast();
  const [name, setName] = useState(user?.user_metadata?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentInfo, setSentInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim() || !email.trim()) {
      pushToast({ variant: 'error', title: 'Please fill out your email, subject, and message.' });
      return;
    }

    setSubmitting(true);
    try {
      if (status === 'authenticated' && supabase) {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (token) {
          const res = await fetch('/api/account?action=support-ticket', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ category, subject, message })
          });
          if (res.ok) {
            setSentInfo('Your support ticket has been logged in our system. We will reply via email.');
            setSubject('');
            setMessage('');
            pushToast({ variant: 'success', title: 'Support ticket submitted' });
            return;
          }
        }
      }

      // Public unauthenticated fallback: open pre-filled email client honestly (no fake DB confirmation)
      const mailto = `mailto:${encodeURIComponent(settings.supportEmail)}?subject=${encodeURIComponent(`[SpendWise ${category}] ${subject}`)}&body=${encodeURIComponent(`From: ${name} (${email})\n\n${message}`)}`;
      window.location.href = mailto;
      setSentInfo(`Prepared an email to ${settings.supportEmail} in your mail client. Signed-in users can also submit tracked support tickets directly.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingBlock: '3rem', maxWidth: 760 }}>
      <Badge variant="brand">Support</Badge>
      <h1 className="t-display" style={{ marginTop: '0.85rem', fontSize: 'clamp(1.9rem, 4vw, 2.5rem)' }}>
        Contact SpendWise
      </h1>
      <p className="t-secondary" style={{ marginTop: '0.6rem' }}>
        Need help with your account, data export, or bug reports? Write to{' '}
        <a href={`mailto:${settings.supportEmail}`} style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
          {settings.supportEmail}
        </a>{' '}
        or send a message below.
      </p>

      <Card padding="1.5rem" style={{ marginTop: '1.75rem' }}>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem' }}>
            <Input label="Your name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Full name" />
            <Input label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem' }}>
            <Select
              label="Topic"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { value: 'general', label: 'General Question' },
                { value: 'account', label: 'Account & Sign-In' },
                { value: 'privacy', label: 'Privacy & Data Deletion' },
                { value: 'bug', label: 'Bug Report' }
              ]}
            />
            <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="How can we help?" />
          </div>
          <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required rows={4} placeholder="Describe your question or issue…" />

          {sentInfo && (
            <div role="status" className="sw-card" style={{ padding: '0.85rem', background: 'var(--color-success-soft)', borderColor: 'var(--color-success-border)', color: 'var(--color-success)' }}>
              {sentInfo}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span className="t-caption" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Mail size={14} aria-hidden="true" /> Direct email: {settings.supportEmail}
            </span>
            <Button type="submit" loading={submitting} leftIcon={<Send size={15} />}>
              {status === 'authenticated' ? 'Submit Support Ticket' : 'Send via Email'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
