import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Download, HelpCircle, Keyboard, LogOut, ShieldAlert, Trash2 } from 'lucide-react';
import { Badge, Card } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { Input, PasswordInput, Select } from '../../components/ui/FormControls';
import { ConfirmDialog } from '../../components/ui/Overlays';
import { EmptyState, useToast } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { APP_VERSION, COUNTRIES, CURRENCIES } from '../../lib/constants';
import { downloadTextFile } from '../../lib/csv';
import { getTodayString } from '../../lib/calculations';
import type { CurrencyCode, UserSegment } from '../../types/finance';

export function NotificationsPage() {
  useDocumentMeta({ title: 'Notifications — SpendWise', description: 'Budget warnings, goal milestones, and account notifications.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const notifPrefs = workspace.userPreferences.notifications;

  const markAll = () => {
    updateWorkspace((p) => ({
      ...p,
      notifications: p.notifications.map((n) => ({ ...n, read: true }))
    }), 'All notifications marked read');
  };

  const clearAll = () => {
    updateWorkspace((p) => ({ ...p, notifications: [] }), 'Notification history cleared');
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Notification Center</h1>
          <p className="t-secondary">Budget threshold alerts, goal milestones, and recurring activity notices.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="outline" size="sm" leftIcon={<CheckCheck size={14} />} onClick={markAll} disabled={workspace.notifications.length === 0}>
            Mark All Read
          </Button>
          <Button variant="ghost" size="sm" onClick={clearAll} disabled={workspace.notifications.length === 0}>
            Clear
          </Button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.25rem', alignItems: 'start' }}>
        <Card padding="1.25rem">
          <h2 className="t-card" style={{ marginBottom: '0.85rem' }}>Notification Preferences</h2>
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {([
              ['budgetWarnings', 'Budget warning & overrun alerts'],
              ['spendingAlerts', 'High-spending pace notices'],
              ['recurringReminders', 'Recurring schedule postings'],
              ['goalMilestones', 'Goal completion milestones'],
              ['securityAlerts', 'Security & account notices'],
              ['productAnnouncements', 'Product announcements']
            ] as const).map(([key, label]) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={notifPrefs[key]}
                  onChange={(e) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      userPreferences: {
                        ...prev.userPreferences,
                        notifications: { ...prev.userPreferences.notifications, [key]: e.target.checked }
                      }
                    }))
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </Card>

        <Card padding="1.25rem">
          <h2 className="t-card" style={{ marginBottom: '0.85rem' }}>Recent Alerts</h2>
          {workspace.notifications.length === 0 ? (
            <EmptyState
              icon={<Bell size={22} />}
              title="All caught up"
              description="Budget alerts, recurring reminders, and goal milestones will appear here."
            />
          ) : (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {workspace.notifications.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    background: n.read ? 'var(--bg-surface)' : 'var(--brand-primary-soft)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '0.75rem'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{n.title}</span>
                      <Badge variant={n.severity === 'danger' ? 'danger' : n.severity === 'warning' ? 'warning' : n.severity === 'success' ? 'success' : 'info'}>
                        {n.severity}
                      </Badge>
                    </div>
                    <p className="t-secondary" style={{ marginTop: '0.2rem' }}>{n.message}</p>
                    <span className="t-caption">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  {!n.read && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        updateWorkspace((p) => ({
                          ...p,
                          notifications: p.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x))
                        }))
                      }
                    >
                      Mark read
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function SettingsPage() {
  useDocumentMeta({ title: 'Settings & Preferences — SpendWise', description: 'Configure display, currency, thresholds, backups, and resets.', noindex: true });

  const { workspace, updateWorkspace, resetWorkspaceData } = useAuth();
  const { setTheme } = useTheme();
  const { pushToast } = useToast();
  const prefs = workspace.userPreferences;

  const [nameDraft, setNameDraft] = useState(prefs.userName);
  const [warnDraft, setWarnDraft] = useState(String(prefs.warningThreshold));
  const [dangerDraft, setDangerDraft] = useState(String(prefs.dangerThreshold));
  const [confirmReset, setConfirmReset] = useState(false);

  const exportFullJson = () => {
    downloadTextFile(
      `SpendWise_Backup_${getTodayString()}.json`,
      JSON.stringify(workspace, null, 2),
      'application/json;charset=utf-8;'
    );
    pushToast({ variant: 'success', title: 'Full JSON backup downloaded.' });
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div>
        <h1 className="t-page">Workspace Settings</h1>
        <p className="t-secondary">Manage currency, theme, budget alert thresholds, backups, and data reset.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.25rem' }}>
        <Card padding="1.35rem" style={{ display: 'grid', gap: '1rem' }}>
          <h2 className="t-card">Preferences</h2>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'end' }}>
            <div style={{ flex: 1 }}>
              <Input label="Display name" value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} />
            </div>
            <Button
              onClick={() =>
                updateWorkspace((p) => ({
                  ...p,
                  userPreferences: { ...p.userPreferences, userName: nameDraft.trim() || p.userPreferences.userName }
                }), 'Display name saved')
              }
            >
              Save
            </Button>
          </div>

          <Select
            label="Default Currency"
            value={prefs.currency}
            onChange={(e) =>
              updateWorkspace((p) => ({
                ...p,
                userPreferences: { ...p.userPreferences, currency: e.target.value as CurrencyCode }
              }), 'Currency updated')
            }
            options={Object.values(CURRENCIES).map((c) => ({ value: c.code, label: c.label }))}
          />

          <Select
            label="Country / Region"
            value={prefs.country}
            onChange={(e) =>
              updateWorkspace((p) => ({
                ...p,
                userPreferences: { ...p.userPreferences, country: e.target.value }
              }), 'Region updated')
            }
            options={COUNTRIES.map((c) => ({ value: c.code, label: c.label }))}
          />

          <Select
            label="Theme"
            value={prefs.theme}
            onChange={(e) => {
              const t = e.target.value as 'light' | 'dark';
              setTheme(t);
              updateWorkspace((p) => ({ ...p, userPreferences: { ...p.userPreferences, theme: t } }));
            }}
            options={[
              { value: 'light', label: 'Light Theme' },
              { value: 'dark', label: 'Dark Theme' }
            ]}
          />

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.88rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={prefs.studentMode}
              onChange={(e) =>
                updateWorkspace((p) => ({
                  ...p,
                  userPreferences: { ...p.userPreferences, studentMode: e.target.checked }
                }), `Student Mode ${e.target.checked ? 'enabled' : 'disabled'}`)
              }
            />
            <span>Enable Student Mode (Pocket Money tracker &amp; academic categories)</span>
          </label>
        </Card>

        <Card padding="1.35rem" style={{ display: 'grid', gap: '1rem' }}>
          <h2 className="t-card">Budget Alert Thresholds</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <Input label="Warning (%)" type="number" min="10" max="99" value={warnDraft} onChange={(e) => setWarnDraft(e.target.value)} />
            <Input label="Exceeded (%)" type="number" min="50" max="200" value={dangerDraft} onChange={(e) => setDangerDraft(e.target.value)} />
          </div>
          <Button
            variant="outline"
            onClick={() =>
              updateWorkspace((p) => ({
                ...p,
                userPreferences: {
                  ...p.userPreferences,
                  warningThreshold: Math.min(99, Math.max(10, Number(warnDraft) || 80)),
                  dangerThreshold: Math.max(50, Number(dangerDraft) || 100)
                }
              }), 'Alert thresholds saved')
            }
          >
            Save Thresholds
          </Button>

          <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', display: 'grid', gap: '0.65rem' }}>
            <h3 className="t-card">Data Portability &amp; Reset</h3>
            <div className="t-caption">
              SpendWise v{APP_VERSION} · {workspace.expenses.length} expenses · {workspace.income.length} income entries
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <Button variant="outline" leftIcon={<Download size={15} />} onClick={exportFullJson}>
                Export JSON Backup
              </Button>
              <Button variant="danger-outline" leftIcon={<Trash2 size={15} />} onClick={() => setConfirmReset(true)}>
                Reset Workspace Data
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetWorkspaceData();
          setConfirmReset(false);
        }}
        title="Reset All Workspace Data?"
        message="This permanently clears all expenses, income, budgets, goals, recurring schedules, and custom categories in your cloud account. Export a JSON/CSV backup first if needed."
        confirmLabel="Yes, Reset to Zero"
      />
    </div>
  );
}

export function ProfilePage() {
  useDocumentMeta({ title: 'Profile — SpendWise', description: 'View account details, verification status, and plan status.', noindex: true });

  const { user, role, workspace, updateWorkspace } = useAuth();
  const prefs = workspace.userPreferences;

  return (
    <div style={{ display: 'grid', gap: '1.25rem', maxWidth: 820 }}>
      <div>
        <h1 className="t-page">Account Profile</h1>
        <p className="t-secondary">Manage your personal segment, verification details, and plan status.</p>
      </div>

      <Card padding="1.5rem" style={{ display: 'grid', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 className="t-section">{prefs.userName}</h2>
            <p className="t-secondary">{user?.email}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <Badge variant={user?.email_confirmed_at ? 'success' : 'warning'}>
              {user?.email_confirmed_at ? 'Email Verified' : 'Unverified'}
            </Badge>
            <Badge variant="brand">Role: {role}</Badge>
            <Badge>Starter (Free)</Badge>
          </div>
        </div>

        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
          <div><dt className="t-caption">User ID</dt><dd className="t-money" style={{ fontSize: '0.8rem', wordBreak: 'break-all' }}>{user?.id}</dd></div>
          <div><dt className="t-caption">Created At</dt><dd className="t-caption">{user?.created_at ? new Date(user.created_at).toLocaleString() : '—'}</dd></div>
          <div><dt className="t-caption">Last Sign-In</dt><dd className="t-caption">{user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : '—'}</dd></div>
        </dl>

        <Select
          label="Profile Segment"
          value={prefs.userSegment}
          onChange={(e) => {
            const seg = e.target.value as UserSegment;
            updateWorkspace((p) => ({
              ...p,
              userPreferences: { ...p.userPreferences, userSegment: seg, studentMode: seg === 'student' }
            }), 'Profile segment updated');
          }}
          options={[
            { value: 'student', label: 'Student' },
            { value: 'professional', label: 'Working Professional' },
            { value: 'freelancer', label: 'Freelancer' },
            { value: 'household', label: 'Household' }
          ]}
        />
      </Card>
    </div>
  );
}

export function SecurityPage() {
  useDocumentMeta({ title: 'Account Security — SpendWise', description: 'Change password, manage active sessions, or delete your account.', noindex: true });

  const { user, supabase, signOut } = useAuth();
  const { pushToast } = useToast();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [delBusy, setDelBusy] = useState(false);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8 || newPassword !== confirmPwd) {
      pushToast({ variant: 'error', title: newPassword !== confirmPwd ? 'Passwords do not match.' : 'Use at least 8 characters.' });
      return;
    }
    if (!supabase) return;
    setPwdBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPwd('');
      pushToast({ variant: 'success', title: 'Password updated successfully.' });
    } catch (err) {
      pushToast({ variant: 'error', title: err instanceof Error ? err.message : 'Password update failed.' });
    } finally {
      setPwdBusy(false);
    }
  };

  const handleAccountDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || confirmEmail.trim() !== user?.email) {
      pushToast({ variant: 'error', title: 'Please type your exact account email to confirm deletion.' });
      return;
    }
    setDelBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const res = await fetch('/api/account?action=request-deletion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ confirmEmail: confirmEmail.trim() })
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Account deletion failed.');
      pushToast({ variant: 'success', title: payload?.message || 'Account deleted.' });
      await signOut('local');
    } catch (err) {
      pushToast({ variant: 'error', title: err instanceof Error ? err.message : 'Deletion failed.' });
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem', maxWidth: 820 }}>
      <div>
        <h1 className="t-page">Account Security &amp; Privacy</h1>
        <p className="t-secondary">Manage password credentials, active sign-in sessions, and self-service data deletion.</p>
      </div>

      <Card padding="1.35rem">
        <h2 className="t-card" style={{ marginBottom: '0.85rem' }}>Change Password</h2>
        <form onSubmit={changePassword} style={{ display: 'grid', gap: '0.85rem', maxWidth: 420 }}>
          <PasswordInput label="New password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <PasswordInput label="Confirm new password" minLength={8} required value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
          <Button type="submit" loading={pwdBusy}>Update Password</Button>
        </form>
      </Card>

      <Card padding="1.35rem" style={{ display: 'grid', gap: '0.85rem' }}>
        <h2 className="t-card">Active Sessions</h2>
        <p className="t-secondary">Sign out on this browser or revoke all active sessions across your devices.</p>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Button variant="outline" leftIcon={<LogOut size={15} />} onClick={() => void signOut('local')}>
            Sign Out This Device
          </Button>
          <Button variant="outline" leftIcon={<LogOut size={15} />} onClick={() => void signOut('global')}>
            Sign Out All Sessions
          </Button>
        </div>
      </Card>

      <Card padding="1.35rem" style={{ borderColor: 'var(--color-danger-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-danger)', marginBottom: '0.5rem' }}>
          <ShieldAlert size={18} aria-hidden="true" />
          <h2 className="t-card text-danger">Delete Account &amp; Data</h2>
        </div>
        <p className="t-secondary" style={{ marginBottom: '1rem' }}>
          Permanently erase your SpendWise cloud data and delete your account. Type <strong>{user?.email}</strong> below to confirm.
        </p>
        <form onSubmit={handleAccountDeletion} style={{ display: 'grid', gap: '0.75rem', maxWidth: 420 }}>
          <Input label="Confirm account email" type="email" required value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} placeholder={user?.email || ''} />
          <Button type="submit" variant="danger" loading={delBusy}>
            Permanently Delete Account
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function HelpPage() {
  useDocumentMeta({ title: 'Help & Shortcuts — SpendWise', description: 'Keyboard shortcuts, accounting formulas, and support links.', noindex: true });

  return (
    <div style={{ display: 'grid', gap: '1.25rem', maxWidth: 860 }}>
      <div>
        <h1 className="t-page">Help &amp; Keyboard Shortcuts</h1>
        <p className="t-secondary">Navigate faster, inspect exact financial formulas, or reach support.</p>
      </div>

      <Card padding="1.35rem">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
          <Keyboard size={18} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
          <h2 className="t-card">Keyboard Shortcuts</h2>
        </div>
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          {[
            ['Ctrl+K / Cmd+K', 'Open global search & command palette'],
            ['Escape', 'Close active dialog, drawer, or command palette'],
            ['Tab / Shift+Tab', 'Navigate focus cleanly inside modals and tables']
          ].map(([key, desc]) => (
            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
              <span className="t-secondary">{desc}</span>
              <kbd className="sw-badge t-money">{key}</kbd>
            </div>
          ))}
        </div>
      </Card>

      <Card padding="1.35rem" style={{ display: 'grid', gap: '0.65rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <HelpCircle size={18} style={{ color: 'var(--brand-secondary)' }} aria-hidden="true" />
          <h2 className="t-card">Financial Formulas &amp; Documentation</h2>
        </div>
        <p className="t-secondary">
          <code>Remaining Budget = Monthly Budget − Monthly Expenses</code> (displays negative values when overspent; income is never added to expense budget caps).
        </p>
        <p className="t-secondary">
          <code>Savings Rate = (Monthly Income − Monthly Expenses) / Monthly Income × 100</code>.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
          <Link to="/contact" className="sw-btn sw-btn-outline sw-btn-sm">Contact Support</Link>
          <Link to="/financial-disclaimer" className="sw-btn sw-btn-ghost sw-btn-sm">Financial Disclaimer</Link>
          <Link to="/privacy-policy" className="sw-btn sw-btn-ghost sw-btn-sm">Privacy Policy</Link>
        </div>
      </Card>
    </div>
  );
}
