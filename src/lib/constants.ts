import type {
  CurrencyCode,
  CurrencyMeta,
  DashboardWidgetConfig,
  PaymentMethod,
  PublicSystemSettings,
  UserPreferences
} from '../types/finance';

export const APP_VERSION = '2.0.0';
export const APP_NAME = 'SpendWise';
export const APP_TAGLINE = 'Personal Finance, Budgeting & Financial Clarity';

export const STORAGE_KEYS = {
  LEGACY_DATA: 'spendwise_app_data_v1',
  THEME: 'spendwise_theme_pref',
  COOKIE_NOTICE: 'spendwise_cookie_notice_v1',
  VERSION: 'spendwise_schema_version'
} as const;

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  INR: { code: 'INR', symbol: '₹', label: 'INR — Indian Rupee', locale: 'en-IN', decimals: 2 },
  USD: { code: 'USD', symbol: '$', label: 'USD — US Dollar', locale: 'en-US', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR — Euro', locale: 'en-IE', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP — British Pound', locale: 'en-GB', decimals: 2 },
  CAD: { code: 'CAD', symbol: 'C$', label: 'CAD — Canadian Dollar', locale: 'en-CA', decimals: 2 },
  AUD: { code: 'AUD', symbol: 'A$', label: 'AUD — Australian Dollar', locale: 'en-AU', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', label: 'JPY — Japanese Yen', locale: 'ja-JP', decimals: 0 }
};

export const COUNTRIES = [
  { code: 'IN', label: 'India', defaultCurrency: 'INR' as CurrencyCode },
  { code: 'US', label: 'United States', defaultCurrency: 'USD' as CurrencyCode },
  { code: 'GB', label: 'United Kingdom', defaultCurrency: 'GBP' as CurrencyCode },
  { code: 'EU', label: 'European Union', defaultCurrency: 'EUR' as CurrencyCode },
  { code: 'CA', label: 'Canada', defaultCurrency: 'CAD' as CurrencyCode },
  { code: 'AU', label: 'Australia', defaultCurrency: 'AUD' as CurrencyCode },
  { code: 'JP', label: 'Japan', defaultCurrency: 'JPY' as CurrencyCode },
  { code: 'OTHER', label: 'Other Region', defaultCurrency: 'USD' as CurrencyCode }
];

export const STANDARD_CATEGORIES = [
  'Food',
  'Transportation',
  'Shopping',
  'Education',
  'Entertainment',
  'Healthcare',
  'Bills',
  'Housing',
  'Utilities',
  'Other'
];

export const STUDENT_CATEGORIES = [
  'Food and Snacks',
  'Books and Stationery',
  'Transportation',
  'Hostel Expenses',
  'College Fees',
  'Entertainment',
  'Pocket Money',
  'Other'
];

export const INCOME_SOURCES = [
  'Salary',
  'Freelance',
  'Business',
  'Pocket Money',
  'Investments',
  'Scholarship',
  'Gifts',
  'Other'
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Wallet',
  'Other'
];

export const DEFAULT_CATEGORY_COLORS: Record<string, string> = {
  Food: '#059669',
  'Food and Snacks': '#059669',
  Transportation: '#2563eb',
  Shopping: '#d97706',
  Education: '#7c3aed',
  'Books and Stationery': '#7c3aed',
  Entertainment: '#db2777',
  Healthcare: '#0891b2',
  Bills: '#dc2626',
  Housing: '#4f46e5',
  Utilities: '#0284c7',
  'Hostel Expenses': '#ea580c',
  'College Fees': '#4338ca',
  'Pocket Money': '#16a34a',
  Salary: '#059669',
  Freelance: '#0284c7',
  Business: '#4f46e5',
  Investments: '#0d9488',
  Scholarship: '#7c3aed',
  Gifts: '#db2777',
  Other: '#64748b'
};

export const CHART_PALETTE = [
  '#059669',
  '#2563eb',
  '#d97706',
  '#7c3aed',
  '#0891b2',
  '#db2777',
  '#ea580c',
  '#4f46e5',
  '#0d9488',
  '#64748b'
];

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetConfig[] = [
  { id: 'overview', visible: true },
  { id: 'budget_progress', visible: true },
  { id: 'student_pocket', visible: true },
  { id: 'spending_summaries', visible: true },
  { id: 'recent_transactions', visible: true },
  { id: 'top_categories', visible: true },
  { id: 'upcoming_recurring', visible: true },
  { id: 'goals_progress', visible: true }
];

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  userName: 'Member',
  currency: 'INR',
  country: 'IN',
  studentMode: false,
  userSegment: 'professional',
  monthlyIncomeRange: '',
  preferredBudgetPeriod: 'monthly',
  theme: 'light',
  warningThreshold: 80,
  dangerThreshold: 100,
  onboardingCompleted: false,
  onboardingStep: 1,
  financialGoalsFocus: [],
  notifications: {
    budgetWarnings: true,
    spendingAlerts: true,
    recurringReminders: true,
    goalMilestones: true,
    securityAlerts: true,
    productAnnouncements: true,
    emailDigest: false
  },
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS
};

export const QUICK_ADD_PRESETS_BY_CURRENCY: Record<CurrencyCode, Array<{ label: string; desc: string; amount: number; category: string }>> = {
  INR: [
    { label: '+ ₹20 Tea / Chai', desc: 'Tea / Chai', amount: 20, category: 'Food' },
    { label: '+ ₹40 Street Food', desc: 'Snacks / Meal', amount: 40, category: 'Food' },
    { label: '+ ₹50 Metro / Bus', desc: 'Local Commute', amount: 50, category: 'Transportation' },
    { label: '+ ₹100 Stationery', desc: 'Books / Stationery', amount: 100, category: 'Education' },
    { label: '+ ₹250 Groceries', desc: 'Daily Groceries', amount: 250, category: 'Food' }
  ],
  USD: [
    { label: '+ $4 Coffee', desc: 'Coffee', amount: 4, category: 'Food' },
    { label: '+ $12 Lunch', desc: 'Lunch', amount: 12, category: 'Food' },
    { label: '+ $3 Transit', desc: 'Subway / Bus', amount: 3, category: 'Transportation' },
    { label: '+ $25 Supplies', desc: 'Supplies', amount: 25, category: 'Education' }
  ],
  EUR: [
    { label: '+ €3.50 Coffee', desc: 'Coffee', amount: 3.5, category: 'Food' },
    { label: '+ €12 Lunch', desc: 'Lunch', amount: 12, category: 'Food' },
    { label: '+ €3 Transit', desc: 'Public Transit', amount: 3, category: 'Transportation' },
    { label: '+ €20 Groceries', desc: 'Groceries', amount: 20, category: 'Food' }
  ],
  GBP: [
    { label: '+ £3.50 Coffee', desc: 'Coffee', amount: 3.5, category: 'Food' },
    { label: '+ £10 Lunch', desc: 'Lunch', amount: 10, category: 'Food' },
    { label: '+ £2.50 Bus / Tube', desc: 'Transit Fare', amount: 2.5, category: 'Transportation' },
    { label: '+ £20 Groceries', desc: 'Groceries', amount: 20, category: 'Food' }
  ],
  CAD: [
    { label: '+ C$4 Coffee', desc: 'Coffee', amount: 4, category: 'Food' },
    { label: '+ C$14 Lunch', desc: 'Lunch', amount: 14, category: 'Food' },
    { label: '+ C$3.50 Transit', desc: 'Transit', amount: 3.5, category: 'Transportation' }
  ],
  AUD: [
    { label: '+ A$5 Coffee', desc: 'Coffee', amount: 5, category: 'Food' },
    { label: '+ A$15 Lunch', desc: 'Lunch', amount: 15, category: 'Food' },
    { label: '+ A$4 Transit', desc: 'Transit', amount: 4, category: 'Transportation' }
  ],
  JPY: [
    { label: '+ ¥400 Coffee', desc: 'Coffee', amount: 400, category: 'Food' },
    { label: '+ ¥900 Lunch', desc: 'Lunch', amount: 900, category: 'Food' },
    { label: '+ ¥250 Train', desc: 'Train Fare', amount: 250, category: 'Transportation' }
  ]
};

export const DEFAULT_PUBLIC_SETTINGS: PublicSystemSettings = {
  siteName: 'SpendWise',
  siteDescription: 'Personal finance, budgeting, and spending intelligence built for real-world financial clarity.',
  supportEmail: 'support@spendwise.app',
  maintenanceMode: false,
  registrationEnabled: true,
  defaultCurrency: 'INR',
  defaultTheme: 'light',
  announcement: {
    enabled: false,
    title: '',
    message: '',
    variant: 'info'
  },
  features: {
    googleAuth: true,
    receiptUploads: true,
    recurringAutomation: true,
    csvImport: true,
    subscriptionsPreview: true
  },
  legalVersions: {
    terms: '2.0.0',
    privacy: '2.0.0',
    cookies: '2.0.0',
    lastUpdated: '2026-11-27'
  }
};

export const LEGAL_EFFECTIVE_DATE = '2026-11-27';
