import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Activity, AlertTriangle, RefreshCw } from 'lucide-react';
import { ChartCanvas } from '../../components/charts/ChartCanvas';
import { Badge, Card } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import { Input, SearchInput, Select } from '../../components/ui/FormControls';
import { ConfirmDialog } from '../../components/ui/Overlays';
import { ErrorState, Skeleton, useToast } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { useSystemSettings } from '../../context/SystemContext';
import { useTheme } from '../../context/ThemeContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { CURRENCIES } from '../../lib/constants';
import type { AppRole, CurrencyCode } from '../../types/finance';

async function adminFetch(supabase: any, path: string, options?: RequestInit) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Valid authentication session required.');
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options?.headers || {})
    }
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(payload?.error || `Admin request failed (${res.status})`);
    err.setupRequired = Boolean(payload?.setupRequired);
    err.missingKey = payload?.missingKey;
    throw err;
  }
  return payload;
}

function AdminSetupBanner({ message }: { message: string }) {
  return (
    <Card padding="1.35rem" style={{ borderColor: 'var(--color-warning-border)', background: 'var(--color-warning-soft)' }}>
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
        <AlertTriangle size={20} className="text-warning" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <div style={{ display: 'grid', gap: '0.45rem' }}>
          <h2 className="t-card">Server-Side Admin Prerequisites Required</h2>
          <p className="t-secondary">{message}</p>
          <p className="t-caption">
            Apply <code>supabase/migrations/20261127000000_spendwise_saas_platform.sql</code>, assign your <code>super_admin</code> row in <code>public.user_roles</code>, and set <code>SUPABASE_SERVICE_ROLE_KEY</code> in server-only environment variables (never <code>VITE_</code>).
          </p>
        </div>
      </div>
    </Card>
  );
}

export function AdminOverviewPage() {
  useDocumentMeta({ title: 'Admin Overview — SpendWise', description: 'Platform user metrics, aggregated transaction volume, and audit overview.', noindex: true });

  const { supabase } = useAuth();
  const { theme } = useTheme();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<{ msg: string; setupRequired?: boolean } | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setErr(null);
    try {
      const payload = await adminFetch(supabase, '/api/admin?action=overview');
      setData(payload);
    } catch (e: any) {
      setErr({ msg: e.message, setupRequired: e.setupRequired });
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const regSeries = useMemo(() => {
    if (!data?.registrations) return null;
    const counts: Record<string, number> = {};
    for (const r of data.registrations) {
      const month = String(r.createdAt || '').slice(0, 7);
      if (month) counts[month] = (counts[month] || 0) + 1;
    }
    const labels = Object.keys(counts).sort();
    if (labels.length === 0) return null;
    const color = theme === 'dark' ? '#cbd5e1' : '#334155';
    return {
      labels,
      values: labels.map((l) => counts[l]),
      config: {
        type: 'bar' as const,
        data: { labels, datasets: [{ label: 'New Registrations', data: labels.map((l) => counts[l]), backgroundColor: '#2563eb', borderRadius: 5 }] },
        options: {
          plugins: { legend: { labels: { color } } },
          scales: { x: { ticks: { color } }, y: { beginAtZero: true, ticks: { color, stepSize: 1 } } }
        }
      }
    };
  }, [data, theme]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 className="t-page">Platform Control Center</h1>
          <p className="t-secondary">Aggregated platform health and metrics. Individual user financial records are never exposed.</p>
        </div>
        <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />} onClick={() => void load()}>Refresh</Button>
      </div>

      {loading && <Skeleton height={140} />}
      {!loading && err?.setupRequired && <AdminSetupBanner message={err.msg} />}
      {!loading && err && !err.setupRequired && <ErrorState message={err.msg} onRetry={() => void load()} />}

      {!loading && data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 185px), 1fr))', gap: '1rem' }}>
            {[
              ['Total Users', data.metrics.totalUsers],
              ['Verified Accounts', data.metrics.verifiedUsers],
              ['Active Users', data.metrics.activeUsers],
              ['Suspended / Disabled', data.metrics.suspendedUsers + data.metrics.disabledUsers],
              ['Daily Active (24h)', data.metrics.dau],
              ['Monthly Active (30d)', data.metrics.mau],
              ['Total Transactions', data.metrics.totalTransactions],
              ['Errors (24h)', data.metrics.errorCount24h]
            ].map(([label, val]) => (
              <Card key={String(label)} padding="1.15rem">
                <span className="t-label">{label}</span>
                <div className="t-money" style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.35rem' }}>{val}</div>
              </Card>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.25rem' }}>
            <Card padding="1.35rem">
              <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Registration Growth</h2>
              <ChartCanvas
                config={regSeries?.config || null}
                height={240}
                ariaLabel="User registration trend"
                summaryText="Monthly registration counts"
                emptyMessage="No registration timestamps recorded yet."
              />
            </Card>

            <Card padding="1.35rem">
              <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Aggregated Platform Volume</h2>
              {Object.keys(data.metrics.volumeByCurrency || {}).length === 0 ? (
                <p className="t-secondary">No normalized transaction volume recorded yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.6rem' }}>
                  {Object.entries(data.metrics.volumeByCurrency).map(([cur, v]: [string, any]) => (
                    <div key={cur} style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <strong>{cur}</strong> <span className="t-caption">({v.count} tx)</span>
                      </div>
                      <div className="t-money" style={{ fontSize: '0.84rem' }}>
                        In: {Number(v.income).toLocaleString()} · Out: {Number(v.expense).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card padding="1.35rem">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h2 className="t-card">Recent Administrative Activity</h2>
              <Link to="/admin/audit-logs" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--brand-secondary)' }}>View all →</Link>
            </div>
            {(data.recentAuditLogs || []).length === 0 ? (
              <p className="t-secondary">No audit entries recorded yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                {data.recentAuditLogs.map((log: any) => (
                  <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', fontSize: '0.84rem' }}>
                    <span><strong>{log.action}</strong> · {log.target_type} ({log.target_id || '—'})</span>
                    <span className="t-caption">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

export function AdminUsersPage() {
  useDocumentMeta({ title: 'User Management — SpendWise Admin', description: 'Inspect account status, verification, roles, and support history.', noindex: true });

  const { supabase, role: callerRole } = useAuth();
  const { pushToast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<{ msg: string; setupRequired?: boolean } | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deletingUser, setDeletingUser] = useState<any>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setErr(null);
    try {
      const payload = await adminFetch(supabase, '/api/admin?action=users');
      setUsers(payload.users || []);
    } catch (e: any) {
      setErr({ msg: e.message, setupRequired: e.setupRequired });
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStatus = async (targetUserId: string, status: 'active' | 'suspended' | 'disabled') => {
    if (!supabase) return;
    try {
      await adminFetch(supabase, '/api/admin?action=update-status', {
        method: 'POST',
        body: JSON.stringify({ targetUserId, status })
      });
      pushToast({ variant: 'success', title: `User status updated to ${status}` });
      void load();
    } catch (e: any) {
      pushToast({ variant: 'error', title: e.message });
    }
  };

  const updateRole = async (targetUserId: string, role: AppRole) => {
    if (!supabase) return;
    try {
      await adminFetch(supabase, '/api/admin?action=update-role', {
        method: 'POST',
        body: JSON.stringify({ targetUserId, role })
      });
      pushToast({ variant: 'success', title: `Role updated to ${role}` });
      void load();
    } catch (e: any) {
      pushToast({ variant: 'error', title: e.message });
    }
  };

  const deleteUser = async () => {
    if (!supabase || !deletingUser) return;
    try {
      await adminFetch(supabase, '/api/admin?action=delete-user', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: deletingUser.id })
      });
      pushToast({ variant: 'success', title: 'User permanently deleted.' });
      setDeletingUser(null);
      void load();
    } catch (e: any) {
      pushToast({ variant: 'error', title: e.message });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (q && !(u.email || '').toLowerCase().includes(q) && !(u.fullName || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, search, statusFilter]);

  const columns: DataColumn<any>[] = [
    {
      key: 'user',
      header: 'User',
      sortValue: (u) => u.email || '',
      render: (u) => (
        <div>
          <Link to={`/admin/users/${u.id}`} style={{ fontWeight: 700, color: 'var(--brand-secondary)' }}>{u.fullName}</Link>
          <div className="t-caption">{u.email}</div>
        </div>
      )
    },
    {
      key: 'verified',
      header: 'Verified',
      sortValue: (u) => (u.verified ? 1 : 0),
      render: (u) => <Badge variant={u.verified ? 'success' : 'warning'}>{u.verified ? 'Verified' : 'Unverified'}</Badge>
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (u) => u.status,
      render: (u) => <Badge variant={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge>
    },
    {
      key: 'role',
      header: 'Role',
      sortValue: (u) => u.role,
      render: (u) =>
        callerRole === 'super_admin' ? (
          <select
            aria-label={`Role for ${u.email}`}
            className="sw-select"
            value={u.role}
            onChange={(e) => void updateRole(u.id, e.target.value as AppRole)}
            style={{ minHeight: 34, padding: '0.2rem 0.5rem', fontSize: '0.8rem', width: 'auto' }}
          >
            {['user', 'analyst', 'support_agent', 'admin', 'super_admin'].map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        ) : (
          <Badge>{u.role}</Badge>
        )
    },
    {
      key: 'created',
      header: 'Created',
      sortValue: (u) => u.createdAt || '',
      render: (u) => <span className="t-caption">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</span>
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {u.status === 'active' ? (
            <Button size="sm" variant="outline" onClick={() => void updateStatus(u.id, 'suspended')}>Suspend</Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => void updateStatus(u.id, 'active')}>Reactivate</Button>
          )}
          {callerRole === 'super_admin' && (
            <Button size="sm" variant="danger-outline" onClick={() => setDeletingUser(u)}>Delete</Button>
          )}
        </div>
      )
    }
  ];

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <h1 className="t-page">User Management</h1>
      {loading && <Skeleton height={160} />}
      {!loading && err?.setupRequired && <AdminSetupBanner message={err.msg} />}
      {!loading && err && !err.setupRequired && <ErrorState message={err.msg} onRetry={() => void load()} />}
      {!loading && !err && (
        <>
          <Card padding="1rem">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.75rem', alignItems: 'end' }}>
              <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Search users by name or email…" />
              <Select
                label="Account Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'active', label: 'Active' },
                  { value: 'suspended', label: 'Suspended' },
                  { value: 'disabled', label: 'Disabled' }
                ]}
              />
            </div>
          </Card>
          <Card padding="0" style={{ overflow: 'hidden' }}>
            <DataTable rows={filtered} columns={columns} getRowId={(u) => u.id} />
          </Card>
        </>
      )}
      <ConfirmDialog
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        onConfirm={() => void deleteUser()}
        title="Permanently Delete User"
        message={`Delete ${deletingUser?.email} and all associated cloud data? This action is audited and irreversible.`}
        confirmLabel="Delete Account"
      />
    </div>
  );
}

export function AdminUserDetailPage() {
  useDocumentMeta({ title: 'User Profile — SpendWise Admin', description: 'Detailed user account metadata.', noindex: true });

  const { id } = useParams();
  const { supabase } = useAuth();
  const [userRecord, setUserRecord] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    adminFetch(supabase, '/api/admin?action=users')
      .then((payload) => {
        setUserRecord((payload.users || []).find((u: any) => u.id === id) || null);
        setTickets((payload.tickets || []).filter((t: any) => t.user_id === id));
      })
      .catch((e) => setErr(e.message));
  }, [supabase, id]);

  if (err) return <ErrorState message={err} />;
  if (!userRecord) return <Card padding="1.5rem"><p className="t-secondary">Loading user profile…</p></Card>;

  return (
    <div style={{ display: 'grid', gap: '1.25rem', maxWidth: 820 }}>
      <Link to="/admin/users" style={{ color: 'var(--brand-secondary)', fontWeight: 600 }}>← Back to Users</Link>
      <Card padding="1.5rem" style={{ display: 'grid', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h1 className="t-page">{userRecord.fullName}</h1>
            <p className="t-secondary">{userRecord.email}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <Badge variant={userRecord.verified ? 'success' : 'warning'}>{userRecord.verified ? 'Verified' : 'Unverified'}</Badge>
            <Badge variant={userRecord.status === 'active' ? 'success' : 'danger'}>{userRecord.status}</Badge>
            <Badge variant="brand">{userRecord.role}</Badge>
          </div>
        </div>

        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '0.85rem' }}>
          <div><dt className="t-caption">User ID</dt><dd className="t-money" style={{ fontSize: '0.8rem', wordBreak: 'break-all' }}>{userRecord.id}</dd></div>
          <div><dt className="t-caption">Registered</dt><dd>{userRecord.createdAt ? new Date(userRecord.createdAt).toLocaleString() : '—'}</dd></div>
          <div><dt className="t-caption">Last Sign-In</dt><dd>{userRecord.lastSignInAt ? new Date(userRecord.lastSignInAt).toLocaleString() : '—'}</dd></div>
          <div><dt className="t-caption">Currency / Country</dt><dd>{userRecord.currency} / {userRecord.country}</dd></div>
        </dl>

        <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
          <h2 className="t-card" style={{ marginBottom: '0.5rem' }}>Support History ({tickets.length})</h2>
          {tickets.length === 0 ? (
            <p className="t-caption">No support tickets submitted by this user.</p>
          ) : (
            tickets.map((t) => (
              <div key={t.id} style={{ padding: '0.65rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', marginBottom: '0.4rem' }}>
                <strong>{t.subject}</strong> · <Badge>{t.status}</Badge>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

export function AdminRolesPage() {
  useDocumentMeta({ title: 'Roles & RBAC — SpendWise Admin', description: 'Server-enforced role permissions matrix.', noindex: true });

  const matrix = [
    ['super_admin', 'Full system administration, role assignment, account deletion, settings, audit logs'],
    ['admin', 'User suspension/reactivation, platform settings, announcements, monitoring, audit read'],
    ['support_agent', 'View user metadata and handle support tickets without access to raw financial ledgers'],
    ['analyst', 'Read-only aggregated platform metrics and audit trails'],
    ['user', 'Standard personal finance access scoped strictly to own auth.uid()']
  ];

  return (
    <div style={{ display: 'grid', gap: '1.25rem', maxWidth: 920 }}>
      <h1 className="t-page">Roles &amp; Server-Enforced RBAC</h1>
      <Card padding="0" style={{ overflow: 'hidden' }}>
        <table className="sw-table">
          <thead><tr><th>Role</th><th>Authorized Capabilities</th></tr></thead>
          <tbody>
            {matrix.map(([role, desc]) => (
              <tr key={role}>
                <td><Badge variant={role === 'super_admin' ? 'brand' : 'neutral'}>{role}</Badge></td>
                <td className="t-secondary">{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card padding="1.25rem">
        <h2 className="t-card">First Super Admin Initialization</h2>
        <p className="t-secondary" style={{ marginTop: '0.4rem' }}>
          Regular users cannot promote themselves via the client or RLS. To grant your own account initial <code>super_admin</code> access, execute this SQL in the Supabase SQL Editor:
        </p>
        <pre style={{ marginTop: '0.75rem', padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', overflowX: 'auto' }}>
{`INSERT INTO public.user_roles (user_id, role)
SELECT id, 'super_admin' FROM auth.users WHERE email = 'your-admin@email.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin';`}
        </pre>
      </Card>
    </div>
  );
}

export function AdminSettingsPage() {
  useDocumentMeta({ title: 'Platform Config — SpendWise Admin', description: 'Configure branding, maintenance mode, registrations, and announcements.', noindex: true });

  const { supabase } = useAuth();
  const { settings, refreshSettings } = useSystemSettings();
  const { pushToast } = useToast();

  const [siteName, setSiteName] = useState(settings.siteName);
  const [siteDesc, setSiteDesc] = useState(settings.siteDescription);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [registrationEnabled, setRegistrationEnabled] = useState(settings.registrationEnabled);
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(settings.defaultCurrency);
  const [defaultTheme, setDefaultTheme] = useState<'light' | 'dark'>(settings.defaultTheme);
  const [annEnabled, setAnnEnabled] = useState(Boolean(settings.announcement?.enabled));
  const [annTitle, setAnnTitle] = useState(settings.announcement?.title || '');
  const [annMessage, setAnnMessage] = useState(settings.announcement?.message || '');
  const [saving, setSaving] = useState(false);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    try {
      await adminFetch(supabase, '/api/admin?action=update-settings', {
        method: 'POST',
        body: JSON.stringify({
          siteName,
          siteDescription: siteDesc,
          supportEmail,
          maintenanceMode,
          registrationEnabled,
          defaultCurrency,
          defaultTheme,
          announcement: { enabled: annEnabled, title: annTitle, message: annMessage, variant: 'info' },
          features: settings.features
        })
      });
      await refreshSettings();
      pushToast({ variant: 'success', title: 'Platform settings updated and logged.' });
    } catch (e: any) {
      pushToast({ variant: 'error', title: e.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem', maxWidth: 820 }}>
      <h1 className="t-page">Platform Configuration</h1>
      <Card padding="1.5rem">
        <form onSubmit={saveSettings} style={{ display: 'grid', gap: '1rem' }}>
          <Input label="Website / Brand Name" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
          <Input label="Site Description" value={siteDesc} onChange={(e) => setSiteDesc(e.target.value)} />
          <Input label="Support Contact Email" type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <Select
              label="Default Currency"
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
              options={Object.values(CURRENCIES).map((c) => ({ value: c.code, label: c.label }))}
            />
            <Select
              label="Default Theme"
              value={defaultTheme}
              onChange={(e) => setDefaultTheme(e.target.value as 'light' | 'dark')}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' }
              ]}
            />
          </div>

          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} />
            <span>Enable Maintenance Mode (redirects regular users to maintenance screen)</span>
          </label>
          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={registrationEnabled} onChange={(e) => setRegistrationEnabled(e.target.checked)} />
            <span>Allow New User Registrations</span>
          </label>

          <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', display: 'grid', gap: '0.65rem' }}>
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 600 }}>
              <input type="checkbox" checked={annEnabled} onChange={(e) => setAnnEnabled(e.target.checked)} />
              <span>Display Global Announcement Banner</span>
            </label>
            <Input label="Announcement Title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
            <Input label="Announcement Message" value={annMessage} onChange={(e) => setAnnMessage(e.target.value)} />
          </div>

          <Button type="submit" loading={saving}>Save Platform Configuration</Button>
        </form>
      </Card>
    </div>
  );
}

export function AdminMonitoringPage() {
  useDocumentMeta({ title: 'System Monitoring — SpendWise Admin', description: 'Live API health, database connectivity, and error logs.', noindex: true });

  const { supabase } = useAuth();
  const [health, setHealth] = useState<any>(null);
  const [overview, setOverview] = useState<any>(null);

  const load = useCallback(async () => {
    const h = await fetch('/api/health', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
    setHealth(h);
    if (supabase) {
      const ov = await adminFetch(supabase, '/api/admin?action=overview').catch(() => null);
      setOverview(ov);
    }
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="t-page">System Health &amp; Monitoring</h1>
        <Button size="sm" variant="outline" leftIcon={<RefreshCw size={14} />} onClick={() => void load()}>Refresh</Button>
      </div>

      {health && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '1rem' }}>
          <Card padding="1.15rem">
            <span className="t-label">API Status</span>
            <div style={{ marginTop: '0.4rem' }}><Badge variant={health.status === 'healthy' ? 'success' : 'warning'}>{health.status}</Badge></div>
          </Card>
          <Card padding="1.15rem">
            <span className="t-label">Auth Reachability</span>
            <div style={{ marginTop: '0.4rem' }}><Badge variant={health.checks.authReachable ? 'success' : 'danger'}>{health.checks.authReachable ? 'Online' : 'Offline'}</Badge></div>
          </Card>
          <Card padding="1.15rem">
            <span className="t-label">Database Reachability</span>
            <div style={{ marginTop: '0.4rem' }}><Badge variant={health.checks.databaseReachable ? 'success' : 'danger'}>{health.checks.databaseReachable ? 'Connected' : 'Error'}</Badge></div>
          </Card>
          <Card padding="1.15rem">
            <span className="t-label">SaaS Migration</span>
            <div style={{ marginTop: '0.4rem' }}><Badge variant={health.checks.saasSchemaApplied ? 'success' : 'warning'}>{health.checks.saasSchemaApplied ? 'Applied' : 'Pending SQL'}</Badge></div>
          </Card>
          <Card padding="1.15rem">
            <span className="t-label">Service Role Env</span>
            <div style={{ marginTop: '0.4rem' }}><Badge variant={health.checks.serviceRoleConfigured ? 'success' : 'warning'}>{health.checks.serviceRoleConfigured ? 'Configured' : 'Not Set'}</Badge></div>
          </Card>
          <Card padding="1.15rem">
            <span className="t-label">Health Probe Latency</span>
            <div className="t-money" style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: '0.35rem' }}>{health.checks.latencyMs}ms</div>
          </Card>
        </div>
      )}

      <Card padding="1.35rem">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Activity size={18} aria-hidden="true" />
          <h2 className="t-card">Recent Application Error Logs</h2>
        </div>
        {(overview?.recentErrors || []).length === 0 ? (
          <p className="t-secondary">No recorded client or API errors in the database.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {overview.recentErrors.map((e: any) => (
              <div key={e.id} style={{ padding: '0.7rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Badge variant="danger">{e.severity}</Badge>
                  <span className="t-caption">{new Date(e.created_at).toLocaleString()}</span>
                </div>
                <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{e.message}</div>
                <div className="t-caption">{e.route || '/'}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function AdminAuditLogsPage() {
  useDocumentMeta({ title: 'Audit Logs — SpendWise Admin', description: 'Tamper-resistant administrative audit log viewer.', noindex: true });

  const { supabase } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [err, setErr] = useState<{ msg: string; setupRequired?: boolean } | null>(null);

  useEffect(() => {
    if (!supabase) return;
    adminFetch(supabase, '/api/admin?action=audit-logs')
      .then((p) => setLogs(p.logs || []))
      .catch((e) => setErr({ msg: e.message, setupRequired: e.setupRequired }));
  }, [supabase]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <h1 className="t-page">Admin Audit Logs</h1>
      {err?.setupRequired && <AdminSetupBanner message={err.msg} />}
      {err && !err.setupRequired && <ErrorState message={err.msg} />}
      {!err && (
        <Card padding="0" style={{ overflow: 'hidden' }}>
          <DataTable
            rows={logs}
            getRowId={(l) => l.id}
            columns={[
              { key: 'time', header: 'Timestamp', sortValue: (l) => l.created_at, render: (l) => <span className="t-caption t-money">{new Date(l.created_at).toLocaleString()}</span> },
              { key: 'actor', header: 'Actor Role', render: (l) => <Badge>{l.actor_role || 'admin'}</Badge> },
              { key: 'action', header: 'Action', render: (l) => <span style={{ fontWeight: 700 }}>{l.action}</span> },
              { key: 'target', header: 'Target', render: (l) => <span className="t-mono t-caption">{l.target_type}: {l.target_id || '—'}</span> },
              { key: 'diff', header: 'New Value', render: (l) => <code style={{ fontSize: '0.75rem' }}>{JSON.stringify(l.new_value || {})}</code> }
            ]}
          />
        </Card>
      )}
    </div>
  );
}
