import { Link, NavLink } from 'react-router-dom';
import { AlertCircle, FileText, History } from 'lucide-react';
import { Badge, Card } from '../../components/ui/DataDisplay';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { LEGAL_EFFECTIVE_DATE } from '../../lib/constants';
import { useSystemSettings } from '../../context/SystemContext';

export type LegalDocKey =
  | 'privacy-policy'
  | 'terms-of-service'
  | 'cookie-policy'
  | 'disclaimer'
  | 'financial-disclaimer'
  | 'data-deletion'
  | 'refund-policy'
  | 'acceptable-use-policy';

interface LegalDocDef {
  slug: LegalDocKey;
  title: string;
  version: string;
  summary: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
}

const LEGAL_DOCS: Record<LegalDocKey, LegalDocDef> = {
  'privacy-policy': {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    version: '2.0.0',
    summary: 'How SpendWise collects, stores, isolates, and deletes account and financial tracking information.',
    sections: [
      {
        heading: '1. Information You Provide',
        paragraphs: [
          'When you register or use SpendWise, we process your account identifiers (email address, display name, authentication provider metadata) and the financial tracking data you enter, including transactions, budgets, categories, accounts, goals, recurring schedules, and optional receipt attachments.',
          'SpendWise does not require bank login credentials and does not automatically scrape external bank accounts.'
        ]
      },
      {
        heading: '2. How Your Data Is Stored & Isolated',
        paragraphs: [
          'Account authentication and user data storage are backed by Supabase Auth and Supabase PostgreSQL. Access to user-specific financial tables is restricted through Row Level Security (RLS) policies tied to your authenticated user ID.',
          'SpendWise does not sell your personal or financial information to third parties or advertisers.'
        ]
      },
      {
        heading: '3. Data Retention, Export & Deletion',
        paragraphs: [
          'You can export your complete transaction history in CSV or JSON format at any time from your workspace. You may also initiate account deletion in Settings → Security or follow the instructions on our Data Deletion Policy page.'
        ]
      },
      {
        heading: '4. Contact',
        paragraphs: [
          'For privacy inquiries or access requests, contact the SpendWise support address listed on our Contact page.'
        ]
      }
    ]
  },
  'terms-of-service': {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    version: '2.0.0',
    summary: 'Rules governing access to and use of the SpendWise personal finance application.',
    sections: [
      {
        heading: '1. Scope of Service',
        paragraphs: [
          'SpendWise provides personal expense, income, budget, goal, and analytics organization tools. SpendWise is not a bank, licensed financial institution, broker, tax preparer, or investment adviser.'
        ]
      },
      {
        heading: '2. Account Responsibilities',
        paragraphs: [
          'You are responsible for maintaining the confidentiality of your sign-in credentials and for verifying the accuracy of financial entries, CSV imports, and budget figures recorded in your account.'
        ]
      },
      {
        heading: '3. Service Availability & Modifications',
        paragraphs: [
          'We aim to maintain reliable access to SpendWise, but the software may undergo scheduled maintenance or feature updates. Material updates to these Terms will update the version number and effective date displayed here.'
        ]
      },
      {
        heading: '4. Termination',
        paragraphs: [
          'You may stop using SpendWise and delete your account at any time. Accounts that violate the Acceptable Use Policy may be suspended or disabled.'
        ]
      }
    ]
  },
  'cookie-policy': {
    slug: 'cookie-policy',
    title: 'Cookie & Browser Storage Policy',
    version: '2.0.0',
    summary: 'Transparency on essential browser storage used for authentication and theme preferences.',
    sections: [
      {
        heading: '1. Strictly Necessary Storage Only',
        paragraphs: [
          'SpendWise currently does not deploy third-party advertising cookies or behavioral tracking pixels.',
          'We use browser localStorage and sessionStorage solely for strictly necessary functionality: maintaining your Supabase authentication session (when Remember Device is selected), storing your Light/Dark theme preference, and retaining legacy pre-cloud browser data until you decide whether to import it.'
        ]
      },
      {
        heading: '2. Managing Browser Storage',
        paragraphs: [
          'You can clear browser storage at any time via your browser settings or sign out from SpendWise to terminate active session tokens.'
        ]
      }
    ]
  },
  'financial-disclaimer': {
    slug: 'financial-disclaimer',
    title: 'Financial Disclaimer',
    version: '2.0.0',
    summary: 'SpendWise is an informational tracking tool and does not provide financial, legal, or tax advice.',
    sections: [
      {
        heading: '1. Not Financial, Investment, or Tax Advice',
        paragraphs: [
          'SpendWise is a personal budgeting, expense categorization, and financial record-organization tool. Nothing displayed within SpendWise — including charts, spending insights, projections, or budget alerts — constitutes professional financial, investment, legal, accounting, or tax advice.'
        ]
      },
      {
        heading: '2. User-Entered Calculations',
        paragraphs: [
          'All totals, remaining budget balances, savings rates, and projections depend entirely on the accuracy and completeness of the records you enter. SpendWise does not connect to live bank feeds or guarantee exchange rates across currencies.'
        ]
      },
      {
        heading: '3. Independent Verification',
        paragraphs: [
          'Before making significant financial, credit, or tax decisions, consult a qualified financial adviser, accountant, or legal professional.'
        ]
      }
    ]
  },
  disclaimer: {
    slug: 'disclaimer',
    title: 'General Disclaimer',
    version: '2.0.0',
    summary: 'General liability and accuracy disclaimer for SpendWise software.',
    sections: [
      {
        heading: '1. As-Is Software Provision',
        paragraphs: [
          'SpendWise is provided on an "as is" and "as available" basis to assist with personal budget tracking. While we strive for exact decimal calculation accuracy and high uptime, we do not warrant uninterrupted availability or fitness for statutory accounting.'
        ]
      },
      {
        heading: '2. Backups',
        paragraphs: [
          'We recommend periodically exporting your ledger to CSV or JSON for your personal archival records.'
        ]
      }
    ]
  },
  'data-deletion': {
    slug: 'data-deletion',
    title: 'Data Deletion Policy',
    version: '2.0.0',
    summary: 'How to permanently delete your SpendWise workspace records and authentication account.',
    sections: [
      {
        heading: '1. Self-Service Deletion Inside the App',
        paragraphs: [
          'Sign in to SpendWise and open Settings → Security → Delete Account. Confirm your account email address to permanently delete your transactions, budgets, goals, recurring rules, and uploaded receipts.'
        ]
      },
      {
        heading: '2. Full Auth Account Removal',
        paragraphs: [
          'When server-side admin deletion is enabled, your Supabase Auth record and all cascading database records are removed immediately. If you cannot access your account, submit a deletion request from our Contact page using your registered email address.'
        ]
      },
      {
        heading: '3. Local Browser Copies',
        paragraphs: [
          'Deleting your cloud account does not automatically erase older unassigned localStorage backups (spendwise_app_data_v1) on your device; you may clear browser site data separately if desired.'
        ]
      }
    ]
  },
  'refund-policy': {
    slug: 'refund-policy',
    title: 'Refund & Subscription Policy',
    version: '2.0.0',
    summary: 'Billing, cancellation, and refund terms applicable if paid plans are introduced.',
    sections: [
      {
        heading: '1. Current Free Availability',
        paragraphs: [
          'SpendWise is currently free to use and does not process customer payments or recurring subscription charges.'
        ]
      },
      {
        heading: '2. Future Paid Tiers',
        paragraphs: [
          'If Pro or Premium paid plans are enabled in the future, billing cycles, renewal dates, cancellation steps, and statutory refund windows will be finalized and reviewed by legal counsel prior to activating checkout.'
        ]
      }
    ]
  },
  'acceptable-use-policy': {
    slug: 'acceptable-use-policy',
    title: 'Acceptable Use Policy',
    version: '2.0.0',
    summary: 'Permitted and prohibited uses of SpendWise services and infrastructure.',
    sections: [
      {
        heading: '1. Permitted Use',
        paragraphs: [
          'SpendWise may be used solely for lawful personal or household financial tracking and budgeting.'
        ]
      },
      {
        heading: '2. Prohibited Activities',
        paragraphs: [
          'Users may not attempt to probe, bypass, or defeat authentication, Row Level Security policies, rate limits, or administrative access controls; upload malicious files or executables as receipts; or automate abusive traffic against SpendWise APIs.'
        ]
      }
    ]
  }
};

const DOC_LIST = Object.values(LEGAL_DOCS);

export function LegalDocumentPage({ docKey }: { docKey: LegalDocKey }) {
  const doc = LEGAL_DOCS[docKey];
  const { settings } = useSystemSettings();

  useDocumentMeta({
    title: `${doc.title} — SpendWise Legal`,
    description: doc.summary,
    canonicalPath: `/${doc.slug}`
  });

  return (
    <div className="container" style={{ paddingBlock: '3rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 260px) minmax(0, 1fr)', gap: '2rem', alignItems: 'start' }} className="sw-legal-grid">
        {/* Sidebar Navigation */}
        <aside className="sw-card" style={{ padding: '1rem', position: 'sticky', top: '5.5rem' }}>
          <div className="t-label" style={{ padding: '0.35rem 0.6rem', marginBottom: '0.4rem' }}>
            Legal &amp; Policy Center
          </div>
          <nav aria-label="Legal documents" style={{ display: 'grid', gap: '0.25rem' }}>
            {DOC_LIST.map((item) => (
              <NavLink
                key={item.slug}
                to={`/${item.slug}`}
                style={({ isActive }) => ({
                  padding: '0.55rem 0.7rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.84rem',
                  fontWeight: isActive ? 700 : 500,
                  background: isActive ? 'var(--brand-primary-soft)' : 'transparent',
                  color: isActive ? 'var(--brand-primary)' : 'var(--text-secondary)'
                })}
              >
                {item.title}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Document Content */}
        <article style={{ minWidth: 0 }}>
          <Card padding="clamp(1.25rem, 3vw, 2.25rem)">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem' }}>
              <Badge variant="brand">
                <FileText size={12} aria-hidden="true" /> Version {doc.version}
              </Badge>
              <Badge>Effective: {LEGAL_EFFECTIVE_DATE}</Badge>
              <Badge>Last Updated: {settings.legalVersions.lastUpdated}</Badge>
            </div>

            <h1 className="t-page" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.15rem)' }}>
              {doc.title}
            </h1>
            <p className="t-body text-secondary" style={{ marginTop: '0.6rem' }}>
              {doc.summary}
            </p>

            {/* Legal Counsel Review Notice */}
            <div
              role="note"
              style={{
                marginTop: '1.25rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-warning-soft)',
                border: '1px solid var(--color-warning-border)',
                display: 'flex',
                gap: '0.65rem',
                alignItems: 'flex-start'
              }}
            >
              <AlertCircle size={18} style={{ color: 'var(--color-warning)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <p className="t-caption" style={{ color: 'var(--text-primary)' }}>
                <strong>Legal Review Notice:</strong> This policy draft accurately describes SpendWise’s technical implementation and is provided for product readiness. Qualified legal counsel should review and tailor all public legal agreements before commercial launch in your target jurisdictions.
              </p>
            </div>

            <div style={{ display: 'grid', gap: '1.5rem', marginTop: '2rem' }}>
              {doc.sections.map((sec) => (
                <section key={sec.heading}>
                  <h2 className="t-section" style={{ fontSize: '1.1rem', marginBottom: '0.55rem' }}>
                    {sec.heading}
                  </h2>
                  <div style={{ display: 'grid', gap: '0.65rem' }}>
                    {sec.paragraphs.map((p, i) => (
                      <p key={i} className="t-body text-secondary">
                        {p}
                      </p>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div
              style={{
                marginTop: '2.25rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                alignItems: 'center'
              }}
            >
              <span className="t-caption" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <History size={14} aria-hidden="true" /> Version history: v2.0.0 ({LEGAL_EFFECTIVE_DATE}) — Initial SaaS legal release; v1.0.0 — Legacy project notice
              </span>
              <Link to="/contact" style={{ color: 'var(--brand-primary)', fontWeight: 600, fontSize: '0.85rem' }}>
                Contact regarding this policy →
              </Link>
            </div>
          </Card>
        </article>
      </div>

      <style>{`
        @media (max-width: 820px) {
          .sw-legal-grid { grid-template-columns: minmax(0, 1fr) !important; }
          .sw-legal-grid aside { position: static !important; }
        }
      `}</style>
    </div>
  );
}
