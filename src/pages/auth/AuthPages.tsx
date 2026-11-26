import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MailCheck, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/DataDisplay';
import { Input, PasswordInput } from '../../components/ui/FormControls';
import { useAuth } from '../../context/AuthContext';
import { useSystemSettings } from '../../context/SystemContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { getSupabaseClient, setRememberDevice } from '../../lib/supabaseClient';

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: 'max(1.5rem, env(safe-area-inset-top)) 1rem max(1.5rem, env(safe-area-inset-bottom))',
        background: 'var(--bg-canvas)'
      }}
    >
      <div style={{ width: 'min(100%, 450px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <Link to="/" aria-label="SpendWise home">
            <BrandLogo size={34} />
          </Link>
          <Link to="/" className="t-caption" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
            <ArrowLeft size={14} aria-hidden="true" /> Back to site
          </Link>
        </div>

        <Card elevated padding="clamp(1.35rem, 4vw, 2.1rem)">
          <h1 className="t-page">{title}</h1>
          <p className="t-secondary" style={{ marginTop: '0.4rem', marginBottom: '1.5rem' }}>
            {subtitle}
          </p>
          {children}
        </Card>
      </div>
    </div>
  );
}

function scorePassword(pwd: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  if (pwd.length === 0) return { score: 0, label: 'Enter at least 8 characters', color: 'var(--border-strong)' };
  if (score <= 1) return { score: 1, label: 'Weak — add uppercase, numbers, or symbols', color: 'var(--color-danger)' };
  if (score === 2) return { score: 2, label: 'Fair — stronger with symbols or more length', color: 'var(--color-warning)' };
  if (score === 3) return { score: 3, label: 'Good password', color: 'var(--brand-secondary)' };
  return { score: 4, label: 'Strong password', color: 'var(--color-success)' };
}

export function LoginPage() {
  useDocumentMeta({ title: 'Sign In — SpendWise', description: 'Sign in to your private SpendWise workspace.', noindex: true });

  const { status, isPasswordRecovery } = useAuth();
  const { settings } = useSystemSettings();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (status === 'authenticated') {
      navigate(isPasswordRecovery ? '/reset-password' : '/app/dashboard', { replace: true });
    }
  }, [status, isPasswordRecovery, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      setRememberDevice(remember);
      const client = await getSupabaseClient();
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setMsg({ kind: 'success', text: 'Signed in. Loading your workspace…' });
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Sign-in failed. Check your credentials.' });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setMsg(null);
    setBusy(true);
    try {
      setRememberDevice(remember);
      const client = await getSupabaseClient();
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: 'select_account' }
        }
      });
      if (error) throw error;
    } catch (err) {
      setBusy(false);
      setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Google sign-in could not be started.' });
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to access your private financial ledger and budgets.">
      <form onSubmit={handleLogin} style={{ display: 'grid', gap: '0.9rem' }}>
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--text-secondary)', cursor: 'pointer', minHeight: 36 }}>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: 'var(--brand-primary)' }}
            />
            <span>Remember this device</span>
          </label>
          <Link to="/forgot-password" style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--brand-primary)' }}>
            Forgot password?
          </Link>
        </div>

        {msg && (
          <div
            role="alert"
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              background: msg.kind === 'error' ? 'var(--color-danger-soft)' : 'var(--color-success-soft)',
              color: msg.kind === 'error' ? 'var(--color-danger)' : 'var(--color-success)',
              border: `1px solid ${msg.kind === 'error' ? 'var(--color-danger-border)' : 'var(--color-success-border)'}`
            }}
          >
            <div>{msg.text}</div>
            {msg.kind === 'error' && /email not confirmed/i.test(msg.text) && email.trim() && (
              <div style={{ marginTop: '0.45rem' }}>
                <Link
                  to={`/verify-email?email=${encodeURIComponent(email.trim())}`}
                  style={{ color: 'var(--brand-primary)', fontWeight: 700, textDecoration: 'underline' }}
                >
                  Resend confirmation email →
                </Link>
              </div>
            )}
          </div>
        )}

        <Button type="submit" size="lg" loading={busy} style={{ width: '100%' }}>
          Sign in
        </Button>
      </form>

      {settings.features.googleAuth && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBlock: '1.15rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            <span style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
            <span>or</span>
            <span style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
          </div>

          <Button variant="outline" size="lg" disabled={busy} onClick={handleGoogle} style={{ width: '100%' }}>
            <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94a11.05 11.05 0 0 1-4.8 7.24l7.73 5.99c4.51-4.16 7.11-10.29 7.11-17.7Z" />
              <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.76l-7.73-5.99c-2.14 1.44-4.88 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
            </svg>
            <span>Continue with Google</span>
          </Button>
        </>
      )}

      <p className="t-secondary" style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.875rem' }}>
        New to SpendWise?{' '}
        <Link to="/register" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  useDocumentMeta({ title: 'Create Account — SpendWise', description: 'Register for a private SpendWise account.', noindex: true });

  const { status } = useAuth();
  const { settings } = useSystemSettings();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (status === 'authenticated') navigate('/app/dashboard', { replace: true });
  }, [status, navigate]);

  const strength = scorePassword(password);

  if (!settings.registrationEnabled) {
    return (
      <AuthShell title="Registrations paused" subtitle="New account registration is currently disabled by the site administrator.">
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', color: 'var(--color-warning)', marginBottom: '1rem' }}>
          <ShieldAlert size={18} aria-hidden="true" />
          <span>Please check back later or contact {settings.supportEmail}.</span>
        </div>
        <Link to="/login" className="sw-btn sw-btn-outline" style={{ width: '100%' }}>Back to sign in</Link>
      </AuthShell>
    );
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!fullName.trim()) return setMsg({ kind: 'error', text: 'Full name is required.' });
    if (password.length < 8) return setMsg({ kind: 'error', text: 'Password must be at least 8 characters.' });
    if (password !== confirmPassword) return setMsg({ kind: 'error', text: 'Passwords do not match.' });
    if (!acceptTerms || !acceptPrivacy) {
      return setMsg({ kind: 'error', text: 'Please accept the Terms of Service and acknowledge the Privacy Policy.' });
    }

    setBusy(true);
    try {
      const client = await getSupabaseClient();
      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            terms_accepted_version: settings.legalVersions.terms,
            privacy_acknowledged_version: settings.legalVersions.privacy
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      });
      if (error) throw error;
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setMsg({
          kind: 'error',
          text: 'An account with this email is already registered. Try signing in or resetting your password.'
        });
        return;
      }
      if (data.session) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`, { replace: true });
      }
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Account creation failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setMsg(null);
    setBusy(true);
    try {
      setRememberDevice(true);
      const client = await getSupabaseClient();
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: 'select_account' }
        }
      });
      if (error) throw error;
    } catch (err) {
      setBusy(false);
      setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Google sign-in could not be started.' });
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Your budgets and transactions stay private to your account.">
      <form onSubmit={handleRegister} style={{ display: 'grid', gap: '0.85rem' }}>
        <Input label="Full name" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" maxLength={100} />
        <Input label="Email address" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <div>
          <PasswordInput
            label="Password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
          />
          <div style={{ marginTop: '0.45rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.3rem', height: 5 }}>
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  style={{
                    borderRadius: 99,
                    background: strength.score >= step ? strength.color : 'var(--border-subtle)',
                    transition: 'background-color 0.2s ease'
                  }}
                />
              ))}
            </div>
            <span className="t-caption" style={{ color: strength.score > 0 ? strength.color : 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
              {strength.label}
            </span>
          </div>
        </div>
        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          minLength={8}
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter password"
        />

        <label style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start', fontSize: '0.82rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} style={{ marginTop: 3, accentColor: 'var(--brand-primary)' }} />
          <span>
            I agree to the{' '}
            <Link to="/terms-of-service" target="_blank" style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/financial-disclaimer" target="_blank" style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
              Financial Disclaimer
            </Link>
            .
          </span>
        </label>

        <label style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start', fontSize: '0.82rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input type="checkbox" checked={acceptPrivacy} onChange={(e) => setAcceptPrivacy(e.target.checked)} style={{ marginTop: 3, accentColor: 'var(--brand-primary)' }} />
          <span>
            I acknowledge the{' '}
            <Link to="/privacy-policy" target="_blank" style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        {msg && (
          <div role="alert" style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}>
            {msg.text}
          </div>
        )}

        <Button type="submit" size="lg" loading={busy} style={{ width: '100%' }}>
          Create account
        </Button>
      </form>

      {settings.features.googleAuth && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBlock: '1.15rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            <span style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
            <span>or</span>
            <span style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
          </div>

          <Button variant="outline" size="lg" disabled={busy} onClick={handleGoogleSignUp} style={{ width: '100%' }}>
            <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94a11.05 11.05 0 0 1-4.8 7.24l7.73 5.99c4.51-4.16 7.11-10.29 7.11-17.7Z" />
              <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.76l-7.73-5.99c-2.14 1.44-4.88 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
            </svg>
            <span>Continue with Google</span>
          </Button>
        </>
      )}

      <p className="t-secondary" style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.875rem' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  useDocumentMeta({ title: 'Reset Password — SpendWise', description: 'Request a password reset email.', noindex: true });

  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const client = await getSupabaseClient();
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?auth=reset`
      });
      if (error) throw error;
      setMsg({ kind: 'success', text: 'If an account exists for that address, a password reset link has been sent.' });
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Unable to send reset email.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email address and we will send a secure recovery link.">
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
        <Input label="Email address" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        {msg && (
          <div
            role="status"
            style={{
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              background: msg.kind === 'error' ? 'var(--color-danger-soft)' : 'var(--color-success-soft)',
              color: msg.kind === 'error' ? 'var(--color-danger)' : 'var(--color-success)'
            }}
          >
            {msg.text}
          </div>
        )}
        <Button type="submit" size="lg" loading={busy} style={{ width: '100%' }}>
          Send reset link
        </Button>
      </form>
      <p style={{ textAlign: 'center', marginTop: '1.15rem' }}>
        <Link to="/login" style={{ color: 'var(--brand-primary)', fontWeight: 600, fontSize: '0.875rem' }}>
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  useDocumentMeta({ title: 'Choose New Password — SpendWise', description: 'Set a new password for your SpendWise account.', noindex: true });

  const { clearPasswordRecoveryFlag } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setMsg({ kind: 'error', text: 'Use at least 8 characters.' });
    if (password !== confirm) return setMsg({ kind: 'error', text: 'Passwords do not match.' });
    setBusy(true);
    try {
      const client = await getSupabaseClient();
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      clearPasswordRecoveryFlag();
      setMsg({ kind: 'success', text: 'Password updated! Redirecting to your workspace…' });
      window.setTimeout(() => navigate('/app/dashboard', { replace: true }), 900);
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Could not update password. Request a new reset link.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" subtitle="Set a strong new password of at least 8 characters.">
      <form onSubmit={handleReset} style={{ display: 'grid', gap: '0.9rem' }}>
        <PasswordInput label="New password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        <PasswordInput label="Confirm new password" minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        {msg && (
          <div
            role="status"
            style={{
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              background: msg.kind === 'error' ? 'var(--color-danger-soft)' : 'var(--color-success-soft)',
              color: msg.kind === 'error' ? 'var(--color-danger)' : 'var(--color-success)'
            }}
          >
            {msg.text}
          </div>
        )}
        <Button type="submit" size="lg" loading={busy} style={{ width: '100%' }}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  useDocumentMeta({ title: 'Verify Email — SpendWise', description: 'Confirm your email address to activate your SpendWise account.', noindex: true });

  const [params] = useSearchParams();
  const initialEmail = params.get('email') || '';
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const resend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      const client = await getSupabaseClient();
      const { error } = await client.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
      });
      if (error) throw error;
      setStatusMsg('Verification email resent. Check your inbox and spam folder.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Verify your email address" subtitle="Your account remains unverified until you open the confirmation link sent to your inbox.">
      <div style={{ display: 'flex', gap: '0.75rem', padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--brand-primary-soft)', color: 'var(--brand-primary)', marginBottom: '1.25rem' }}>
        <MailCheck size={20} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <p className="t-caption" style={{ color: 'var(--text-primary)' }}>
          Once you verify your email link, you can sign in and complete your quick onboarding setup.
        </p>
      </div>

      <form onSubmit={resend} style={{ display: 'grid', gap: '0.85rem' }}>
        <Input label="Registered email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        {statusMsg && <p className="t-caption" role="status">{statusMsg}</p>}
        <Button type="submit" variant="outline" loading={busy} style={{ width: '100%' }}>
          Resend verification email
        </Button>
      </form>

      <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
        <Link to="/login" className="sw-btn sw-btn-primary" style={{ width: '100%' }}>
          Proceed to Sign In
        </Link>
      </div>
    </AuthShell>
  );
}

export function AuthCallbackPage() {
  useDocumentMeta({ title: 'Signing In — SpendWise', description: 'Completing authentication callback.', noindex: true });

  const { status, isPasswordRecovery, workspace } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [callbackErr, setCallbackErr] = useState<string | null>(null);
  const [crossDeviceHint, setCrossDeviceHint] = useState(false);

  useEffect(() => {
    let active = true;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const errDesc = params.get('error_description') || hashParams.get('error_description') || params.get('error') || hashParams.get('error');
    if (errDesc) {
      setCallbackErr(errDesc);
      return;
    }

    const tokenHash = params.get('token_hash');
    const otpType = params.get('type') as 'signup' | 'recovery' | 'email' | 'magiclink' | 'email_change' | null;

    void (async () => {
      try {
        const client = await getSupabaseClient();

        // Supabase detectSessionInUrl already exchanges ?code=... once during initialize().
        // Do NOT call exchangeCodeForSession(code) a second time or it races and deletes the PKCE verifier.
        const initRes = await client.auth.initialize();
        if (initRes?.error && active) {
          const msg = initRes.error.message || 'Authentication callback failed.';
          if (/code verifier|pkce/i.test(msg)) {
            setCrossDeviceHint(true);
            setCallbackErr('Your email confirmation or login link was processed, or opened from another browser/app without the original device session.');
          } else {
            setCallbackErr(msg);
          }
          return;
        }

        if (tokenHash && otpType) {
          const { error: otpErr } = await client.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
          if (otpErr && active) {
            setCallbackErr(otpErr.message);
            return;
          }
        }

        const { data, error: sessErr } = await client.auth.getSession();
        if (sessErr && active) {
          setCallbackErr(sessErr.message);
          return;
        }
        if (!data.session && !params.get('code') && !tokenHash && !hashParams.get('access_token') && active) {
          setCallbackErr('No active login token found in the callback URL. Try signing in again.');
        }
      } catch (err) {
        if (active) {
          setCallbackErr(err instanceof Error ? err.message : 'Callback failed.');
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [params]);

  useEffect(() => {
    if (status === 'authenticated') {
      if (isPasswordRecovery || params.get('auth') === 'reset' || params.get('type') === 'recovery') {
        navigate('/reset-password', { replace: true });
      } else if (!workspace.userPreferences.onboardingCompleted) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/app/dashboard', { replace: true });
      }
    }
  }, [status, isPasswordRecovery, workspace.userPreferences.onboardingCompleted, navigate, params]);

  return (
    <AuthShell
      title={callbackErr ? (crossDeviceHint ? 'Email link verified' : 'Authentication issue') : 'Completing sign-in…'}
      subtitle={callbackErr || 'Validating your secure token and loading your SpendWise workspace.'}
    >
      {callbackErr ? (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div
            style={{
              padding: '0.85rem',
              borderRadius: 'var(--radius-md)',
              background: crossDeviceHint ? 'var(--color-success-soft)' : 'var(--color-danger-soft)',
              color: crossDeviceHint ? 'var(--color-success)' : 'var(--color-danger)'
            }}
          >
            {crossDeviceHint
              ? 'If you opened your confirmation link in a different browser or mail app, sign in below with your email and password.'
              : callbackErr}
          </div>
          <Link to="/login" className="sw-btn sw-btn-primary">Sign In with Email or Google</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', paddingBlock: '1rem' }}>
          <CheckCircle2 size={20} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
          <span className="t-secondary">Verifying credentials with Supabase…</span>
        </div>
      )}
    </AuthShell>
  );
}
