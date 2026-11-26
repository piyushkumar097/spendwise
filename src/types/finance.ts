export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY';
export type ThemeMode = 'light' | 'dark' | 'system';
export type TransactionType = 'expense' | 'income';
export type BudgetPeriodType = 'monthly' | 'weekly' | 'annual' | 'custom';
export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
export type AccountType = 'cash' | 'bank' | 'upi' | 'card' | 'wallet' | 'savings';
export type PaymentMethod = 'Cash' | 'UPI' | 'Debit Card' | 'Credit Card' | 'Bank Transfer' | 'Wallet' | 'Other';
export type AppRole = 'super_admin' | 'admin' | 'support_agent' | 'analyst' | 'user';
export type AccountStatus = 'active' | 'suspended' | 'disabled' | 'pending_deletion';
export type UserSegment = 'student' | 'professional' | 'freelancer' | 'household';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
  decimals: number;
}

export interface CategoryItem {
  id: string;
  name: string;
  kind: TransactionType;
  icon: string;
  color: string;
  isDefault?: boolean;
  isStudentOnly?: boolean;
}

export interface AccountItem {
  id: string;
  name: string;
  type: AccountType;
  currency: CurrencyCode;
  openingBalance: number;
  isArchived?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  category: string; // category for expense, source for income
  description: string;
  date: string; // YYYY-MM-DD
  accountId?: string;
  paymentMethod?: PaymentMethod | string;
  merchant?: string;
  notes?: string;
  receiptPath?: string;
  receiptName?: string;
  recurringRuleId?: string;
  isRecurring?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface BudgetPlan {
  id: string;
  periodType: BudgetPeriodType;
  periodKey: string; // e.g., YYYY-MM, YYYY-Wxx, YYYY, or custom ID
  label: string;
  startDate?: string;
  endDate?: string;
  amount: number;
  currency: CurrencyCode;
  rolloverEnabled?: boolean;
  rolloverAmount?: number;
  warningThreshold?: number;
  dangerThreshold?: number;
}

export interface GoalContribution {
  id: string;
  amount: number;
  date: string;
  note?: string;
}

export interface FinancialGoal {
  id: string;
  title: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  currency: CurrencyCode;
  deadline?: string;
  notes?: string;
  contributions: GoalContribution[];
  createdAt: string;
  updatedAt?: string;
}

export interface RecurringRule {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  currency: CurrencyCode;
  category: string;
  accountId?: string;
  paymentMethod?: PaymentMethod | string;
  merchant?: string;
  frequency: RecurringFrequency;
  intervalDays?: number;
  nextOccurrence: string; // YYYY-MM-DD
  endDate?: string;
  status: 'active' | 'paused' | 'completed';
  lastGeneratedDate?: string;
  notes?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  type: 'budget_warning' | 'budget_exceeded' | 'goal_milestone' | 'recurring_due' | 'security' | 'announcement' | 'system';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  actionUrl?: string;
  read: boolean;
  createdAt: string;
}

export type DashboardWidgetId =
  | 'overview'
  | 'budget_progress'
  | 'student_pocket'
  | 'spending_summaries'
  | 'recent_transactions'
  | 'upcoming_recurring'
  | 'goals_progress'
  | 'top_categories';

export interface DashboardWidgetConfig {
  id: DashboardWidgetId;
  visible: boolean;
}

export interface UserPreferences {
  userName: string;
  currency: CurrencyCode;
  country: string;
  studentMode: boolean;
  userSegment: UserSegment;
  monthlyIncomeRange?: string;
  preferredBudgetPeriod: BudgetPeriodType;
  theme: 'light' | 'dark';
  warningThreshold: number;
  dangerThreshold: number;
  onboardingCompleted: boolean;
  onboardingStep: number;
  financialGoalsFocus?: string[];
  notifications: {
    budgetWarnings: boolean;
    spendingAlerts: boolean;
    recurringReminders: boolean;
    goalMilestones: boolean;
    securityAlerts: boolean;
    productAnnouncements: boolean;
    emailDigest: boolean;
  };
  dashboardWidgets: DashboardWidgetConfig[];
}

export interface SpendWiseWorkspaceState {
  version: string;
  expenses: TransactionRecord[]; // Preserves legacy v1 array compatibility
  income: TransactionRecord[]; // Preserves legacy v1 array compatibility
  monthlyBudgets: Record<string, number>;
  categoryBudgets: Record<string, Record<string, number>>;
  customCategories: string[];
  customIncomeSources: string[];
  categoryMetadata: Record<string, { icon: string; color: string }>;
  accounts: AccountItem[];
  budgets: BudgetPlan[]; // Extended non-monthly / rollover budget definitions
  goals: FinancialGoal[];
  recurringRules: RecurringRule[];
  notifications: NotificationItem[];
  userPreferences: UserPreferences;
  legalConsent?: {
    termsVersion: string;
    privacyVersion: string;
    acceptedAt: string;
  };
}

export interface PublicSystemSettings {
  siteName: string;
  siteDescription: string;
  supportEmail: string;
  maintenanceMode: boolean;
  registrationEnabled: boolean;
  defaultCurrency: CurrencyCode;
  defaultTheme: 'light' | 'dark';
  announcement?: {
    enabled: boolean;
    title: string;
    message: string;
    variant: 'info' | 'warning' | 'success';
  };
  features: {
    googleAuth: boolean;
    receiptUploads: boolean;
    recurringAutomation: boolean;
    csvImport: boolean;
    subscriptionsPreview: boolean;
  };
  legalVersions: {
    terms: string;
    privacy: string;
    cookies: string;
    lastUpdated: string;
  };
}
