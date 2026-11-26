import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Overlays';
import { useToast } from '../components/ui/Feedback';
import { getSupabaseClient, setRememberDevice } from '../lib/supabaseClient';
import {
  createEmptyWorkspaceState,
  loadUserWorkspace,
  saveUserWorkspace
} from '../lib/dataRepository';
import {
  calculateBudgetUsagePercent,
  getCurrentMonthString,
  getMonthlyExpensesTotal
} from '../lib/calculations';
import { useTheme } from './ThemeContext';
import type { AppRole, SpendWiseWorkspaceState } from '../types/finance';

export type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated' | 'error';

interface AuthContextValue {
  status: AuthStatus;
  error: string | null;
  user: User | null;
  role: AppRole;
  isPasswordRecovery: boolean;
  normalizedSchemaActive: boolean;
  supabase: SupabaseClient | null;
  workspace: SpendWiseWorkspaceState;
  saving: boolean;
  updateWorkspace: (updater: (prev: SpendWiseWorkspaceState) => SpendWiseWorkspaceState, toastMessage?: string) => void;
  resetWorkspaceData: () => void;
  signOut: (scope?: 'local' | 'global') => Promise<void>;
  retryAuth: () => Promise<void>;
  refreshRole: () => Promise<void>;
  clearPasswordRecoveryFlag: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { pushToast } = useToast();
  const { setTheme } = useTheme();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AppRole>('user');
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [normalizedSchemaActive, setNormalizedSchemaActive] = useState(false);
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [workspace, setWorkspace] = useState<SpendWiseWorkspaceState>(() => createEmptyWorkspaceState());
  const [saving, setSaving] = useState(false);
  const [pendingLegacyImport, setPendingLegacyImport] = useState<SpendWiseWorkspaceState | null>(null);

  const activeUserIdRef = useRef<string | null>(null);
  const statusRef = useRef<AuthStatus>('loading');
  const activationPromiseRef = useRef<Promise<void> | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const schemaActiveRef = useRef(false);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const loadRoleForToken = useCallback(async (token?: string) => {
    if (!token) {
      setRole('user');
      return;
    }
    try {
      const res = await fetch('/api/account?action=role', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      });
      if (res.ok) {
        const data = await res.json();
        setRole((data?.role as AppRole) || 'user');
        if (typeof data?.schemaApplied === 'boolean') {
          schemaActiveRef.current = data.schemaApplied;
          setNormalizedSchemaActive(data.schemaApplied);
        }
      }
    } catch {
      setRole('user');
    }
  }, []);

  const refreshRole = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    await loadRoleForToken(data.session?.access_token);
  }, [loadRoleForToken, supabase]);

  const activateUser = useCallback(
    async (client: SupabaseClient, nextUser: User, accessToken?: string) => {
      if (activeUserIdRef.current === nextUser.id && statusRef.current === 'authenticated') {
        setUser(nextUser);
        return;
      }
      if (activationPromiseRef.current) {
        await activationPromiseRef.current.catch(() => {});
        if (activeUserIdRef.current === nextUser.id && statusRef.current === 'authenticated') return;
      }

      const task = (async () => {
        setStatus('loading');
        setError(null);
        setUser(nextUser);

        const fallbackName =
          nextUser.user_metadata?.full_name ||
          nextUser.user_metadata?.name ||
          nextUser.email?.split('@')[0] ||
          'Member';

        const [loaded] = await Promise.all([
          loadUserWorkspace(client, nextUser.id, fallbackName),
          loadRoleForToken(accessToken)
        ]);

        schemaActiveRef.current = loaded.normalizedSchemaActive;
        setNormalizedSchemaActive(loaded.normalizedSchemaActive);

        if (!loaded.existsInCloud && loaded.legacyLocalData) {
          setWorkspace(loaded.state);
          setPendingLegacyImport(loaded.legacyLocalData);
        } else if (!loaded.existsInCloud) {
          await saveUserWorkspace(client, nextUser.id, loaded.state, loaded.normalizedSchemaActive);
          setWorkspace(loaded.state);
        } else {
          setWorkspace(loaded.state);
          setTheme(loaded.state.userPreferences.theme || 'light');
        }

        activeUserIdRef.current = nextUser.id;
        statusRef.current = 'authenticated';
        setStatus('authenticated');
      })();

      activationPromiseRef.current = task;
      try {
        await task;
      } finally {
        activationPromiseRef.current = null;
      }
    },
    [loadRoleForToken, setTheme]
  );

  const boot = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const callbackError = query.get('error_description') || hash.get('error_description');
      if (callbackError) {
        setError(callbackError);
      }
      const recovery =
        query.get('auth') === 'reset' ||
        query.get('type') === 'recovery' ||
        hash.get('type') === 'recovery';
      if (recovery) setIsPasswordRecovery(true);

      const client = await getSupabaseClient();
      setSupabase(client);

      const { data, error: sessionErr } = await client.auth.getSession();
      if (sessionErr) throw sessionErr;

      if (data.session?.user) {
        await activateUser(client, data.session.user, data.session.access_token);
      } else {
        activeUserIdRef.current = null;
        setUser(null);
        setRole('user');
        setStatus('unauthenticated');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to authentication service.');
      setStatus('error');
    }
  }, [activateUser]);

  useEffect(() => {
    let mounted = true;
    let subscription: { unsubscribe: () => void } | null = null;

    void boot().then(async () => {
      if (!mounted) return;
      try {
        const client = await getSupabaseClient();
        if (!mounted) return;
        const { data } = client.auth.onAuthStateChange((event, session) => {
          if (event === 'PASSWORD_RECOVERY') {
            setIsPasswordRecovery(true);
          }
          if (event === 'SIGNED_OUT' || (!session && event === 'TOKEN_REFRESHED')) {
            activeUserIdRef.current = null;
            statusRef.current = 'unauthenticated';
            setUser(null);
            setRole('user');
            setWorkspace(createEmptyWorkspaceState());
            setStatus('unauthenticated');
          } else if (
            session?.user &&
            ['SIGNED_IN', 'TOKEN_REFRESHED', 'PASSWORD_RECOVERY', 'USER_UPDATED'].includes(event)
          ) {
            window.setTimeout(() => {
              activateUser(client, session.user, session.access_token).catch((err) => {
                setError(err instanceof Error ? err.message : 'Session activation failed.');
                setStatus('error');
              });
            }, 0);
          }
        });
        subscription = data.subscription;
      } catch {
        // handled by boot()
      }
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
    // Run once on mount; auth state changes are driven via Supabase onAuthStateChange
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistWorkspace = useCallback(
    (nextState: SpendWiseWorkspaceState) => {
      if (!supabase || !user) return;
      setSaving(true);
      const userId = user.id;
      const schemaActive = schemaActiveRef.current;
      saveQueueRef.current = saveQueueRef.current
        .catch(() => {})
        .then(() => saveUserWorkspace(supabase, userId, nextState, schemaActive))
        .catch((err) => {
          pushToast({
            variant: 'error',
            title: 'Cloud sync failed',
            description: err instanceof Error ? err.message : 'Your change could not be saved.'
          });
        })
        .finally(() => {
          setSaving(false);
        });
    },
    [supabase, user, pushToast]
  );

  const updateWorkspace = useCallback(
    (updater: (prev: SpendWiseWorkspaceState) => SpendWiseWorkspaceState, toastMessage?: string) => {
      setWorkspace((prev) => {
        const next = updater(prev);

        // Automated budget threshold alert notifications when expenses increase
        const month = getCurrentMonthString();
        const budget = Number(next.monthlyBudgets[month]) || 0;
        if (budget > 0 && next.expenses.length > prev.expenses.length) {
          const prevSpent = getMonthlyExpensesTotal(prev.expenses, month, prev.userPreferences.currency);
          const nextSpent = getMonthlyExpensesTotal(next.expenses, month, next.userPreferences.currency);
          const prevPct = calculateBudgetUsagePercent(budget, prevSpent);
          const nextPct = calculateBudgetUsagePercent(budget, nextSpent);
          const warnThresh = next.userPreferences.warningThreshold || 80;
          const dangerThresh = next.userPreferences.dangerThreshold || 100;

          if (prevPct < dangerThresh && nextPct >= dangerThresh && next.userPreferences.notifications.budgetWarnings) {
            next.notifications = [
              {
                id: `notif_bud_${Date.now()}`,
                type: 'budget_exceeded',
                title: 'Monthly budget exceeded',
                message: `Spending reached ${nextPct}% of your ${month} budget.`,
                severity: 'danger',
                actionUrl: '/app/budgets',
                read: false,
                createdAt: new Date().toISOString()
              },
              ...next.notifications
            ];
          } else if (prevPct < warnThresh && nextPct >= warnThresh && next.userPreferences.notifications.budgetWarnings) {
            next.notifications = [
              {
                id: `notif_warn_${Date.now()}`,
                type: 'budget_warning',
                title: 'Budget warning threshold reached',
                message: `You have used ${nextPct}% of your ${month} spending limit.`,
                severity: 'warning',
                actionUrl: '/app/budgets',
                read: false,
                createdAt: new Date().toISOString()
              },
              ...next.notifications
            ];
          }
        }

        if (next.userPreferences.theme !== prev.userPreferences.theme) {
          setTheme(next.userPreferences.theme);
        }

        persistWorkspace(next);
        return next;
      });
      if (toastMessage) {
        pushToast({ variant: 'success', title: toastMessage });
      }
    },
    [persistWorkspace, pushToast, setTheme]
  );

  const resetWorkspaceData = useCallback(() => {
    const fresh = createEmptyWorkspaceState(
      user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Member'
    );
    fresh.userPreferences.onboardingCompleted = true;
    fresh.userPreferences.theme = workspace.userPreferences.theme;
    setWorkspace(fresh);
    persistWorkspace(fresh);
    pushToast({ variant: 'success', title: 'Workspace data reset to clean zero-data defaults.' });
  }, [user, workspace.userPreferences.theme, persistWorkspace, pushToast]);

  const signOut = useCallback(
    async (scope: 'local' | 'global' = 'local') => {
      if (!supabase) return;
      setRememberDevice(true);
      await supabase.auth.signOut({ scope });
      activeUserIdRef.current = null;
      setUser(null);
      setRole('user');
      setStatus('unauthenticated');
    },
    [supabase]
  );

  const handleConfirmLegacyImport = async (shouldImport: boolean) => {
    if (!supabase || !user || !pendingLegacyImport) return;
    const chosen = shouldImport ? pendingLegacyImport : createEmptyWorkspaceState(workspace.userPreferences.userName);
    chosen.userPreferences.onboardingCompleted = shouldImport;
    setPendingLegacyImport(null);
    setWorkspace(chosen);
    setTheme(chosen.userPreferences.theme || 'light');
    await saveUserWorkspace(supabase, user.id, chosen, normalizedSchemaActive);
    pushToast({
      variant: 'success',
      title: shouldImport ? 'Existing browser data imported safely.' : 'Started with clean workspace.'
    });
  };

  return (
    <AuthContext.Provider
      value={{
        status,
        error,
        user,
        role,
        isPasswordRecovery,
        normalizedSchemaActive,
        supabase,
        workspace,
        saving,
        updateWorkspace,
        resetWorkspaceData,
        signOut,
        retryAuth: boot,
        refreshRole,
        clearPasswordRecoveryFlag: () => setIsPasswordRecovery(false)
      }}
    >
      {children}
      <Dialog
        open={Boolean(pendingLegacyImport)}
        onClose={() => void handleConfirmLegacyImport(false)}
        title="Import existing browser data?"
        description="Previous unassigned SpendWise records were found on this browser."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => void handleConfirmLegacyImport(false)}>
              Start fresh
            </Button>
            <Button variant="primary" onClick={() => void handleConfirmLegacyImport(true)}>
              Import into {user?.email || 'this account'}
            </Button>
          </>
        }
      >
        <p className="t-secondary">
          Found{' '}
          <strong className="t-money">
            {(pendingLegacyImport?.expenses.length || 0) + (pendingLegacyImport?.income.length || 0)}
          </strong>{' '}
          existing transaction(s) and saved settings in local browser storage. Importing copies them to your private
          cloud account without deleting the local backup.
        </p>
      </Dialog>
    </AuthContext.Provider>
  );
}
