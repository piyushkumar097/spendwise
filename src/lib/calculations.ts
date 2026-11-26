import { CURRENCIES } from './constants';
import type {
  AccountItem,
  CurrencyCode,
  RecurringFrequency,
  RecurringRule,
  TransactionRecord
} from '../types/finance';

/**
 * Exact decimal money arithmetic using integer minor units (e.g., paise/cents)
 * to avoid IEEE-754 floating-point drift (0.1 + 0.2 !== 0.3).
 */
export function getCurrencyDecimals(currency: CurrencyCode = 'INR'): number {
  return CURRENCIES[currency]?.decimals ?? 2;
}

export function toMinorUnits(amount: number | string, decimals = 2): number {
  const num = typeof amount === 'string' ? Number(amount.trim()) : Number(amount);
  if (!Number.isFinite(num)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((num + Number.EPSILON) * factor);
}

export function fromMinorUnits(minor: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Number((minor / factor).toFixed(decimals));
}

export function roundMoney(amount: number, currency: CurrencyCode = 'INR'): number {
  const decimals = getCurrencyDecimals(currency);
  return fromMinorUnits(toMinorUnits(amount, decimals), decimals);
}

export function addMoney(a: number, b: number, currency: CurrencyCode = 'INR'): number {
  const decimals = getCurrencyDecimals(currency);
  return fromMinorUnits(toMinorUnits(a, decimals) + toMinorUnits(b, decimals), decimals);
}

export function subtractMoney(a: number, b: number, currency: CurrencyCode = 'INR'): number {
  const decimals = getCurrencyDecimals(currency);
  return fromMinorUnits(toMinorUnits(a, decimals) - toMinorUnits(b, decimals), decimals);
}

export function formatMoney(
  amount: number,
  currencyCode: CurrencyCode = 'INR',
  options?: { signed?: boolean; compact?: boolean }
): string {
  const meta = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: options?.compact ? 0 : meta.decimals,
    maximumFractionDigits: meta.decimals,
    notation: options?.compact ? 'compact' : 'standard'
  }).format(abs);

  if (num < 0) return `-${formatted}`;
  if (options?.signed && num > 0) return `+${formatted}`;
  return formatted;
}

export function getTodayString(dateObj = new Date()): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthString(dateObj = new Date()): string {
  return getTodayString(dateObj).slice(0, 7);
}

export function formatDisplayDate(dateStr: string, locale = 'en-US'): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr || '—';
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(utcDate);
}

export function formatMonthName(monthStr: string, locale = 'en-US'): string {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return monthStr || '—';
  const [y, m] = monthStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(utcDate);
}

export function getLastNMonths(baseMonth: string, count = 6): string[] {
  const [y, m] = /^\d{4}-\d{2}$/.test(baseMonth)
    ? baseMonth.split('-').map(Number)
    : getCurrentMonthString().split('-').map(Number);
  const list: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    list.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return list;
}

export function getPreviousMonth(monthStr: string): string {
  return getLastNMonths(monthStr, 2)[0];
}

export function filterByMonth<T extends { date?: string }>(records: T[], monthStr: string): T[] {
  if (!monthStr || !Array.isArray(records)) return [];
  return records.filter((item) => typeof item.date === 'string' && item.date.startsWith(monthStr));
}

export function groupAmountsByCurrency(
  records: Array<{ amount: number; currency?: CurrencyCode }>,
  defaultCurrency: CurrencyCode = 'INR'
): Record<CurrencyCode, number> {
  const minorTotals = new Map<CurrencyCode, number>();
  for (const item of records) {
    const cur = (item.currency || defaultCurrency) as CurrencyCode;
    const dec = getCurrencyDecimals(cur);
    minorTotals.set(cur, (minorTotals.get(cur) || 0) + toMinorUnits(item.amount, dec));
  }
  const out = {} as Record<CurrencyCode, number>;
  for (const [cur, minor] of minorTotals.entries()) {
    out[cur] = fromMinorUnits(minor, getCurrencyDecimals(cur));
  }
  return out;
}

/**
 * Sums amounts strictly for the requested currency so mixed currencies
 * are never silently summed together without conversion.
 */
export function sumAmountsForCurrency(
  records: Array<{ amount: number; currency?: CurrencyCode }>,
  currency: CurrencyCode = 'INR',
  fallbackCurrency: CurrencyCode = currency
): number {
  const dec = getCurrencyDecimals(currency);
  let minor = 0;
  for (const item of records) {
    const itemCur = item.currency || fallbackCurrency;
    if (itemCur === currency) {
      minor += toMinorUnits(item.amount, dec);
    }
  }
  return fromMinorUnits(minor, dec);
}

export function sumAmounts(
  records: Array<{ amount: number; currency?: CurrencyCode }>,
  currency: CurrencyCode = 'INR'
): number {
  return sumAmountsForCurrency(records, currency, currency);
}

export function getDistinctCurrencies(
  records: Array<{ currency?: CurrencyCode }>,
  defaultCurrency: CurrencyCode = 'INR'
): CurrencyCode[] {
  const set = new Set<CurrencyCode>();
  for (const r of records) {
    set.add((r.currency || defaultCurrency) as CurrencyCode);
  }
  return Array.from(set);
}

export function getMonthlyExpensesTotal(
  expenses: TransactionRecord[],
  monthStr: string,
  currency: CurrencyCode = 'INR'
): number {
  return sumAmountsForCurrency(filterByMonth(expenses, monthStr), currency, currency);
}

export function getMonthlyIncomeTotal(
  income: TransactionRecord[],
  monthStr: string,
  currency: CurrencyCode = 'INR'
): number {
  return sumAmountsForCurrency(filterByMonth(income, monthStr), currency, currency);
}

/**
 * Remaining Budget = Monthly Budget - Monthly Expenses (Same Month)
 * Returns negative values accurately when overspent.
 */
export function calculateRemainingBudget(
  monthlyBudget: number,
  totalExpenses: number,
  currency: CurrencyCode = 'INR'
): number {
  return subtractMoney(Number(monthlyBudget) || 0, Number(totalExpenses) || 0, currency);
}

export function calculateBudgetUsagePercent(monthlyBudget: number, totalExpenses: number): number {
  const b = Number(monthlyBudget) || 0;
  const e = Number(totalExpenses) || 0;
  if (b <= 0) return 0;
  return Math.round((e / b) * 100);
}

export function getBudgetStatus(
  usagePercent: number,
  budget: number,
  warningThreshold = 80,
  dangerThreshold = 100
): 'safe' | 'warning' | 'danger' {
  if (!budget || budget <= 0) return 'safe';
  if (usagePercent >= dangerThreshold) return 'danger';
  if (usagePercent >= warningThreshold) return 'warning';
  return 'safe';
}

export function calculateSavingsRate(incomeTotal: number, expenseTotal: number): number {
  if (incomeTotal <= 0) return 0;
  const savings = incomeTotal - expenseTotal;
  return Math.round((savings / incomeTotal) * 100);
}

export function calculateProjectedMonthlySpend(
  monthlySpent: number,
  monthStr: string,
  todayStr = getTodayString(),
  currency: CurrencyCode = 'INR'
): number {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return monthlySpent;
  const [y, m] = monthStr.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const currentMonth = todayStr.slice(0, 7);
  if (monthStr !== currentMonth) return monthlySpent;
  const elapsedDays = Math.max(Number(todayStr.slice(8, 10)) || 1, 1);
  return roundMoney((monthlySpent / elapsedDays) * daysInMonth, currency);
}

export function getCategoryBreakdown(
  expenses: TransactionRecord[],
  monthStr: string,
  currency: CurrencyCode = 'INR'
): Record<string, number> {
  const list = filterByMonth(expenses, monthStr);
  const dec = getCurrencyDecimals(currency);
  const minorMap = new Map<string, number>();

  for (const item of list) {
    if ((item.currency || currency) !== currency) continue;
    const cat = item.category || 'Other';
    minorMap.set(cat, (minorMap.get(cat) || 0) + toMinorUnits(item.amount, dec));
  }

  const breakdown: Record<string, number> = {};
  for (const [cat, minor] of minorMap.entries()) {
    breakdown[cat] = fromMinorUnits(minor, dec);
  }
  return breakdown;
}

export function isDateInCurrentWeek(dateStr: string, referenceDate = new Date()): boolean {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [ty, tm, td] = dateStr.split('-').map(Number);
  const target = Date.UTC(ty, tm - 1, td);

  const ref = new Date(referenceDate.getTime());
  const day = ref.getDay();
  const diffToMonday = ref.getDate() - day + (day === 0 ? -6 : 1);
  const mondayLocal = new Date(ref.getFullYear(), ref.getMonth(), diffToMonday);
  const mondayUtc = Date.UTC(mondayLocal.getFullYear(), mondayLocal.getMonth(), mondayLocal.getDate());
  const sundayUtc = mondayUtc + 6 * 86400000;

  return target >= mondayUtc && target <= sundayUtc;
}

export function getTodaySpending(
  expenses: TransactionRecord[],
  todayStr = getTodayString(),
  currency: CurrencyCode = 'INR'
): number {
  return sumAmountsForCurrency(
    expenses.filter((e) => e.date === todayStr),
    currency,
    currency
  );
}

export function getWeekSpending(
  expenses: TransactionRecord[],
  currency: CurrencyCode = 'INR',
  referenceDate = new Date()
): number {
  return sumAmountsForCurrency(
    expenses.filter((e) => isDateInCurrentWeek(e.date, referenceDate)),
    currency,
    currency
  );
}

export function getAverageDailySpending(
  monthlyTotal: number,
  monthStr: string,
  todayStr = getTodayString(),
  currency: CurrencyCode = 'INR'
): number {
  const [y, m] = /^\d{4}-\d{2}$/.test(monthStr)
    ? monthStr.split('-').map(Number)
    : [new Date().getFullYear(), new Date().getMonth() + 1];
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const elapsed =
    todayStr && monthStr === todayStr.slice(0, 7)
      ? Math.max(Number(todayStr.slice(8, 10)) || 1, 1)
      : daysInMonth;
  return roundMoney(monthlyTotal / elapsed, currency);
}

export function getHighestExpense(
  expenses: TransactionRecord[],
  monthStr: string,
  currency?: CurrencyCode
): TransactionRecord | null {
  const list = filterByMonth(expenses, monthStr).filter((item) =>
    currency ? (item.currency || currency) === currency : true
  );
  if (list.length === 0) return null;
  return list.reduce((max, curr) => ((Number(curr.amount) || 0) > (Number(max.amount) || 0) ? curr : max), list[0]);
}

export function computeAccountBalance(
  account: AccountItem,
  expenses: TransactionRecord[],
  income: TransactionRecord[]
): number {
  const dec = getCurrencyDecimals(account.currency);
  let minor = toMinorUnits(account.openingBalance, dec);
  for (const inc of income) {
    if (inc.accountId === account.id && (inc.currency || account.currency) === account.currency) {
      minor += toMinorUnits(inc.amount, dec);
    }
  }
  for (const exp of expenses) {
    if (exp.accountId === account.id && (exp.currency || account.currency) === account.currency) {
      minor -= toMinorUnits(exp.amount, dec);
    }
  }
  return fromMinorUnits(minor, dec);
}

export function advanceDateByFrequency(
  dateStr: string,
  frequency: RecurringFrequency,
  intervalDays = 30
): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (frequency === 'daily') {
    dt.setUTCDate(dt.getUTCDate() + 1);
  } else if (frequency === 'weekly') {
    dt.setUTCDate(dt.getUTCDate() + 7);
  } else if (frequency === 'monthly') {
    const targetMonth = dt.getUTCMonth() + 1;
    const targetYear = dt.getUTCFullYear() + Math.floor(targetMonth / 12);
    const normMonth = targetMonth % 12;
    const maxDay = new Date(Date.UTC(targetYear, normMonth + 1, 0)).getUTCDate();
    return `${targetYear}-${String(normMonth + 1).padStart(2, '0')}-${String(Math.min(d, maxDay)).padStart(2, '0')}`;
  } else if (frequency === 'yearly') {
    const nextYear = dt.getUTCFullYear() + 1;
    const maxDay = new Date(Date.UTC(nextYear, m, 0)).getUTCDate();
    return `${nextYear}-${String(m).padStart(2, '0')}-${String(Math.min(d, maxDay)).padStart(2, '0')}`;
  } else {
    dt.setUTCDate(dt.getUTCDate() + Math.max(1, Math.round(intervalDays || 1)));
  }
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Generates any due recurring transactions up to `todayStr` without duplicating
 * existing transactions (checked by `(recurringRuleId, date)` composite key).
 */
export function collectDueRecurringTransactions(
  rules: RecurringRule[],
  existingExpenses: TransactionRecord[],
  existingIncome: TransactionRecord[],
  todayStr = getTodayString()
): {
  newExpenses: TransactionRecord[];
  newIncome: TransactionRecord[];
  updatedRules: RecurringRule[];
} {
  const existingKeys = new Set<string>();
  for (const tx of [...existingExpenses, ...existingIncome]) {
    if (tx.recurringRuleId && tx.date) {
      existingKeys.add(`${tx.recurringRuleId}::${tx.date}`);
    }
  }

  const newExpenses: TransactionRecord[] = [];
  const newIncome: TransactionRecord[] = [];
  const updatedRules: RecurringRule[] = rules.map((rule) => {
    if (rule.status !== 'active') return rule;
    let cursor = rule.nextOccurrence;
    let lastGen = rule.lastGeneratedDate;
    let safety = 0;
    let nextStatus: RecurringRule['status'] = rule.status;

    while (cursor && cursor <= todayStr && safety < 24) {
      safety++;
      if (rule.endDate && cursor > rule.endDate) {
        nextStatus = 'completed';
        break;
      }

      const composite = `${rule.id}::${cursor}`;
      if (!existingKeys.has(composite)) {
        existingKeys.add(composite);
        const tx: TransactionRecord = {
          id: `rec_${rule.id}_${cursor}_${safety}`,
          type: rule.type,
          amount: roundMoney(rule.amount, rule.currency),
          currency: rule.currency,
          category: rule.category,
          description: rule.description,
          date: cursor,
          accountId: rule.accountId,
          paymentMethod: rule.paymentMethod,
          merchant: rule.merchant,
          notes: rule.notes ? `${rule.notes} (Auto-generated recurring)` : 'Auto-generated from recurring schedule',
          recurringRuleId: rule.id,
          isRecurring: true,
          createdAt: new Date().toISOString()
        };
        if (rule.type === 'expense') newExpenses.push(tx);
        else newIncome.push(tx);
        lastGen = cursor;
      }

      const nextDate = advanceDateByFrequency(cursor, rule.frequency, rule.intervalDays);
      if (rule.endDate && nextDate > rule.endDate) {
        cursor = nextDate;
        nextStatus = 'completed';
        break;
      }
      cursor = nextDate;
    }

    return {
      ...rule,
      nextOccurrence: cursor,
      lastGeneratedDate: lastGen,
      status: nextStatus
    };
  });

  return { newExpenses, newIncome, updatedRules };
}
