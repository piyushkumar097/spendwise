import type { SupabaseClient } from '@supabase/supabase-js';
import {
  APP_VERSION,
  DEFAULT_DASHBOARD_WIDGETS,
  DEFAULT_USER_PREFERENCES,
  STORAGE_KEYS
} from './constants';
import { collectDueRecurringTransactions } from './calculations';
import type { SpendWiseWorkspaceState, TransactionRecord } from '../types/finance';

export function createEmptyWorkspaceState(userName = 'Member'): SpendWiseWorkspaceState {
  return {
    version: APP_VERSION,
    expenses: [],
    income: [],
    monthlyBudgets: {},
    categoryBudgets: {},
    customCategories: [],
    customIncomeSources: [],
    categoryMetadata: {},
    accounts: [],
    budgets: [],
    goals: [],
    recurringRules: [],
    notifications: [],
    userPreferences: {
      ...DEFAULT_USER_PREFERENCES,
      userName,
      dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS.map((w) => ({ ...w }))
    }
  };
}

function removeLegacyDemoData(target: SpendWiseWorkspaceState): boolean {
  const expLen = target.expenses.length;
  const incLen = target.income.length;
  target.expenses = target.expenses.filter((item) => item.id !== 'demo_street_food_20261105');
  target.income = target.income.filter((item) => item.id !== 'demo_income_pocket_money_001');

  const month = '2026-11';
  let removedBudget = false;
  if (target.monthlyBudgets[month] === 4000) {
    delete target.monthlyBudgets[month];
    removedBudget = true;
  }

  const legacyCaps: Record<string, number> = {
    Food: 1500,
    'Food and Snacks': 1500,
    Transportation: 800,
    'Books and Stationery': 1000
  };
  const savedCaps = target.categoryBudgets[month];
  if (
    savedCaps &&
    Object.keys(savedCaps).length === Object.keys(legacyCaps).length &&
    Object.keys(legacyCaps).every((cat) => savedCaps[cat] === legacyCaps[cat])
  ) {
    delete target.categoryBudgets[month];
    removedBudget = true;
  }

  return expLen !== target.expenses.length || incLen !== target.income.length || removedBudget;
}

function normalizeLegacyTransaction(raw: any, forcedType: 'expense' | 'income', defaultCurrency: string): TransactionRecord {
  return {
    id: String(raw?.id || `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
    type: forcedType,
    amount: Number(raw?.amount) || 0,
    currency: (raw?.currency || defaultCurrency || 'INR') as TransactionRecord['currency'],
    category: String(forcedType === 'expense' ? raw?.category || 'Other' : raw?.source || raw?.category || 'Other'),
    description: String(raw?.description || 'Transaction'),
    date: String(raw?.date || ''),
    accountId: raw?.accountId || undefined,
    paymentMethod: raw?.paymentMethod || undefined,
    merchant: raw?.merchant || undefined,
    notes: raw?.notes || '',
    receiptPath: raw?.receiptPath || undefined,
    receiptName: raw?.receiptName || undefined,
    recurringRuleId: raw?.recurringRuleId || undefined,
    isRecurring: Boolean(raw?.isRecurring),
    createdAt: raw?.createdAt || new Date().toISOString(),
    updatedAt: raw?.updatedAt
  };
}

export function normalizeWorkspaceState(raw: any, fallbackName = 'Member'): SpendWiseWorkspaceState {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawPrefs = src.userPreferences && typeof src.userPreferences === 'object' ? src.userPreferences : {};
  const currency = rawPrefs.currency || DEFAULT_USER_PREFERENCES.currency;

  const normalized: SpendWiseWorkspaceState = {
    version: APP_VERSION,
    expenses: Array.isArray(src.expenses)
      ? src.expenses.map((e: any) => normalizeLegacyTransaction(e, 'expense', currency))
      : [],
    income: Array.isArray(src.income)
      ? src.income.map((i: any) => normalizeLegacyTransaction(i, 'income', currency))
      : [],
    monthlyBudgets:
      src.monthlyBudgets && typeof src.monthlyBudgets === 'object' && !Array.isArray(src.monthlyBudgets)
        ? { ...src.monthlyBudgets }
        : {},
    categoryBudgets:
      src.categoryBudgets && typeof src.categoryBudgets === 'object' && !Array.isArray(src.categoryBudgets)
        ? { ...src.categoryBudgets }
        : {},
    customCategories: Array.isArray(src.customCategories) ? src.customCategories : [],
    customIncomeSources: Array.isArray(src.customIncomeSources) ? src.customIncomeSources : [],
    categoryMetadata:
      src.categoryMetadata && typeof src.categoryMetadata === 'object' ? { ...src.categoryMetadata } : {},
    accounts: Array.isArray(src.accounts) ? src.accounts : [],
    budgets: Array.isArray(src.budgets) ? src.budgets : [],
    goals: Array.isArray(src.goals) ? src.goals : [],
    recurringRules: Array.isArray(src.recurringRules) ? src.recurringRules : [],
    notifications: Array.isArray(src.notifications) ? src.notifications : [],
    legalConsent: src.legalConsent,
    userPreferences: {
      ...DEFAULT_USER_PREFERENCES,
      ...rawPrefs,
      userName: rawPrefs.userName && rawPrefs.userName !== 'Student' ? rawPrefs.userName : fallbackName,
      notifications: {
        ...DEFAULT_USER_PREFERENCES.notifications,
        ...(rawPrefs.notifications || {})
      },
      dashboardWidgets:
        Array.isArray(rawPrefs.dashboardWidgets) && rawPrefs.dashboardWidgets.length > 0
          ? rawPrefs.dashboardWidgets
          : DEFAULT_DASHBOARD_WIDGETS.map((w) => ({ ...w }))
    }
  };

  // Existing v1 users who already have transactions/budgets skip forced onboarding unless explicitly false
  if (
    rawPrefs.onboardingCompleted === undefined &&
    (normalized.expenses.length > 0 ||
      normalized.income.length > 0 ||
      Object.keys(normalized.monthlyBudgets).length > 0)
  ) {
    normalized.userPreferences.onboardingCompleted = true;
  }

  return normalized;
}

export function readUnassignedLegacyLocalData(): SpendWiseWorkspaceState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.LEGACY_DATA);
    if (!raw) return null;
    const parsed = normalizeWorkspaceState(JSON.parse(raw));
    removeLegacyDemoData(parsed);
    const hasData =
      parsed.expenses.length > 0 ||
      parsed.income.length > 0 ||
      Object.keys(parsed.monthlyBudgets).length > 0 ||
      Object.keys(parsed.categoryBudgets).length > 0 ||
      parsed.customCategories.length > 0;
    return hasData ? parsed : null;
  } catch {
    return null;
  }
}

export interface LoadUserWorkspaceResult {
  state: SpendWiseWorkspaceState;
  existsInCloud: boolean;
  legacyLocalData: SpendWiseWorkspaceState | null;
  normalizedSchemaActive: boolean;
}

function toLegacyCompatiblePayload(state: SpendWiseWorkspaceState) {
  return {
    ...state,
    // Keep v1.2 `source` field on income items so older v1 readers remain 100% compatible
    income: state.income.map((i) => ({ ...i, source: i.category }))
  };
}

export async function loadUserWorkspace(
  client: SupabaseClient,
  userId: string,
  fallbackName: string
): Promise<LoadUserWorkspaceResult> {
  const { data: legacyRow, error: legacyErr } = await client
    .from('spendwise_user_data')
    .select('payload')
    .eq('user_id', userId)
    .maybeSingle();

  if (legacyErr) throw legacyErr;

  // Probe optional normalized SaaS profile table cleanly
  let normalizedSchemaActive = false;
  let profileRow: any = null;
  try {
    const { data: profData, error: profErr } = await client
      .from('profiles')
      .select('user_id,full_name,country,preferred_currency,budget_period,user_segment,student_mode,onboarding_completed,onboarding_step,status')
      .eq('user_id', userId)
      .maybeSingle();
    if (!profErr) {
      normalizedSchemaActive = true;
      profileRow = profData;
    }
  } catch {
    normalizedSchemaActive = false;
  }

  if (legacyRow?.payload) {
    const state = normalizeWorkspaceState(legacyRow.payload, profileRow?.full_name || fallbackName);
    const cleaned = removeLegacyDemoData(state);

    // Run idempotent due recurring transactions automatically
    const recurringOutcome = collectDueRecurringTransactions(
      state.recurringRules,
      state.expenses,
      state.income
    );
    const hasNewRecurring =
      recurringOutcome.newExpenses.length > 0 || recurringOutcome.newIncome.length > 0;
    if (hasNewRecurring) {
      state.expenses = [...recurringOutcome.newExpenses, ...state.expenses];
      state.income = [...recurringOutcome.newIncome, ...state.income];
      state.recurringRules = recurringOutcome.updatedRules;
      state.notifications.unshift({
        id: `notif_rec_${Date.now()}`,
        type: 'recurring_due',
        title: 'Recurring transactions posted',
        message: `Generated ${recurringOutcome.newExpenses.length + recurringOutcome.newIncome.length} scheduled transaction(s).`,
        severity: 'info',
        actionUrl: '/app/recurring',
        read: false,
        createdAt: new Date().toISOString()
      });
    }

    if (profileRow) {
      state.userPreferences.onboardingCompleted = Boolean(
        profileRow.onboarding_completed || state.userPreferences.onboardingCompleted
      );
    }

    if (cleaned || hasNewRecurring) {
      await saveUserWorkspace(client, userId, state, normalizedSchemaActive);
    }

    return {
      state,
      existsInCloud: true,
      legacyLocalData: null,
      normalizedSchemaActive
    };
  }

  const fresh = createEmptyWorkspaceState(profileRow?.full_name || fallbackName);
  const legacyLocalData = readUnassignedLegacyLocalData();

  return {
    state: fresh,
    existsInCloud: false,
    legacyLocalData,
    normalizedSchemaActive
  };
}

export async function saveUserWorkspace(
  client: SupabaseClient,
  userId: string,
  state: SpendWiseWorkspaceState,
  normalizedSchemaActive = false
): Promise<void> {
  const payload = toLegacyCompatiblePayload(state);
  const nowIso = new Date().toISOString();

  const { error } = await client
    .from('spendwise_user_data')
    .upsert(
      {
        user_id: userId,
        payload,
        updated_at: nowIso
      },
      { onConflict: 'user_id' }
    );
  if (error) throw error;

  // Dual-write profile/preferences & summary tables when normalized SaaS schema is applied
  if (normalizedSchemaActive) {
    const prefs = state.userPreferences;
    await Promise.allSettled([
      client.from('profiles').upsert(
        {
          user_id: userId,
          full_name: prefs.userName,
          country: prefs.country,
          preferred_currency: prefs.currency,
          budget_period: prefs.preferredBudgetPeriod,
          user_segment: prefs.userSegment,
          student_mode: prefs.studentMode,
          monthly_income_range: prefs.monthlyIncomeRange || null,
          financial_goals_focus: prefs.financialGoalsFocus || [],
          onboarding_completed: prefs.onboardingCompleted,
          onboarding_step: prefs.onboardingStep,
          last_seen_at: nowIso
        },
        { onConflict: 'user_id' }
      ),
      client.from('user_preferences').upsert(
        {
          user_id: userId,
          theme: prefs.theme,
          warning_threshold: prefs.warningThreshold,
          danger_threshold: prefs.dangerThreshold,
          notifications: prefs.notifications,
          dashboard_widgets: prefs.dashboardWidgets
        },
        { onConflict: 'user_id' }
      )
    ]);
  }
}

export async function uploadReceiptFile(
  client: SupabaseClient,
  userId: string,
  file: File
): Promise<{ path: string; name: string }> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (!allowed.includes(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or PDF receipt files are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Receipt file size must be 5 MB or less.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${userId}/${Date.now()}_${safeName}`;
  const { error } = await client.storage.from('receipts').upload(storagePath, file, {
    contentType: file.type,
    upsert: false
  });
  if (error) throw error;
  return { path: storagePath, name: file.name };
}

export async function getReceiptSignedUrl(client: SupabaseClient, receiptPath: string): Promise<string> {
  const { data, error } = await client.storage.from('receipts').createSignedUrl(receiptPath, 300);
  if (error || !data?.signedUrl) throw error || new Error('Could not generate signed receipt URL.');
  return data.signedUrl;
}
