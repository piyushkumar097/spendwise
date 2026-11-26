import { describe, expect, it } from 'vitest';
import {
  addMoney,
  advanceDateByFrequency,
  calculateBudgetUsagePercent,
  calculateRemainingBudget,
  calculateSavingsRate,
  collectDueRecurringTransactions,
  computeAccountBalance,
  formatMoney,
  getBudgetStatus,
  getMonthlyExpensesTotal,
  subtractMoney
} from '../calculations';
import { buildTransactionsCsv, parseTransactionsCsv } from '../csv';
import { normalizeWorkspaceState } from '../dataRepository';
import type { AccountItem, RecurringRule, TransactionRecord } from '../../types/finance';

describe('SpendWise Exact Money Arithmetic & Budgets', () => {
  it('avoids floating point drift with exact minor-unit calculations', () => {
    expect(addMoney(0.1, 0.2, 'USD')).toBe(0.3);
    expect(subtractMoney(100, 120.55, 'INR')).toBe(-20.55);
  });

  it('computes negative remaining budget when overspent and never mixes currencies', () => {
    const expenses: TransactionRecord[] = [
      { id: '1', type: 'expense', amount: 150, currency: 'INR', category: 'Food', description: 'Meal', date: '2026-11-10', createdAt: '2026-11-10' },
      { id: '2', type: 'expense', amount: 75, currency: 'INR', category: 'Bills', description: 'Data', date: '2026-11-12', createdAt: '2026-11-12' },
      { id: '3', type: 'expense', amount: 50, currency: 'USD', category: 'Shopping', description: 'Cloud', date: '2026-11-12', createdAt: '2026-11-12' }
    ];

    const inrSpent = getMonthlyExpensesTotal(expenses, '2026-11', 'INR');
    expect(inrSpent).toBe(225);
    expect(calculateRemainingBudget(100, inrSpent, 'INR')).toBe(-125);
    expect(calculateBudgetUsagePercent(100, inrSpent)).toBe(225);
    expect(getBudgetStatus(225, 100)).toBe('danger');
    expect(getBudgetStatus(85, 100)).toBe('warning');
    expect(getBudgetStatus(50, 100)).toBe('safe');
  });

  it('formats INR with Indian numbering and USD with US numbering', () => {
    expect(formatMoney(125000, 'INR')).toContain('1,25,000.00');
    expect(formatMoney(125000, 'USD')).toBe('$125,000.00');
    expect(formatMoney(-500, 'INR')).toContain('-');
  });

  it('computes savings rate and account balance accurately', () => {
    expect(calculateSavingsRate(10000, 7500)).toBe(25);
    expect(calculateSavingsRate(0, 500)).toBe(0);

    const acc: AccountItem = {
      id: 'acc1',
      name: 'Bank',
      type: 'bank',
      currency: 'INR',
      openingBalance: 1000,
      createdAt: '2026-11-01'
    };
    const inc: TransactionRecord[] = [
      { id: 'i1', type: 'income', amount: 500, currency: 'INR', category: 'Salary', description: 'Pay', date: '2026-11-05', accountId: 'acc1', createdAt: '2026-11-05' }
    ];
    const exp: TransactionRecord[] = [
      { id: 'e1', type: 'expense', amount: 300, currency: 'INR', category: 'Food', description: 'Dinner', date: '2026-11-06', accountId: 'acc1', createdAt: '2026-11-06' }
    ];
    expect(computeAccountBalance(acc, exp, inc)).toBe(1200);
  });
});

describe('Recurring Schedules & Duplicate Prevention', () => {
  it('advances monthly dates cleanly across month-end boundaries', () => {
    expect(advanceDateByFrequency('2026-01-31', 'monthly')).toBe('2026-02-28');
    expect(advanceDateByFrequency('2026-11-01', 'weekly')).toBe('2026-11-08');
  });

  it('generates due transactions without duplicating existing rule occurrences', () => {
    const rule: RecurringRule = {
      id: 'rule1',
      type: 'expense',
      description: 'Internet',
      amount: 799,
      currency: 'INR',
      category: 'Bills',
      frequency: 'monthly',
      nextOccurrence: '2026-11-01',
      status: 'active',
      createdAt: '2026-10-01'
    };

    const firstPass = collectDueRecurringTransactions([rule], [], [], '2026-11-15');
    expect(firstPass.newExpenses).toHaveLength(1);
    expect(firstPass.newExpenses[0].date).toBe('2026-11-01');
    expect(firstPass.updatedRules[0].nextOccurrence).toBe('2026-12-01');

    // Re-running with the same rule & existing generated expense produces zero duplicates
    const secondPass = collectDueRecurringTransactions(
      [{ ...rule, nextOccurrence: '2026-11-01' }],
      firstPass.newExpenses,
      [],
      '2026-11-15'
    );
    expect(secondPass.newExpenses).toHaveLength(0);
  });
});

describe('CSV Export / Import & State Compatibility', () => {
  it('exports UTF-8 BOM CSV and detects duplicates on import', () => {
    const existing: TransactionRecord[] = [
      { id: 'e1', type: 'expense', amount: 45, currency: 'INR', category: 'Food', description: 'Tea', date: '2026-11-20', createdAt: '2026-11-20' }
    ];
    const csv = buildTransactionsCsv(existing, [], 'INR');
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const parsed = parseTransactionsCsv(
      'Date,Description,Amount,Type,Category\n2026-11-20,Tea,45,expense,Food\n2026-11-21,Metro,30,expense,Transportation',
      existing,
      'INR'
    );
    expect(parsed).toHaveLength(2);
    expect(parsed[0].isDuplicate).toBe(true);
    expect(parsed[1].isDuplicate).toBe(false);
    expect(parsed[1].error).toBeUndefined();
  });

  it('normalizes legacy v1 payload cleanly while preserving user entries', () => {
    const state = normalizeWorkspaceState({
      expenses: [{ id: 'user_exp_1', description: 'Notebook', amount: 120, category: 'Education', date: '2026-11-20' }],
      income: [{ id: 'user_inc_1', description: 'Allowance', amount: 2000, source: 'Pocket Money', date: '2026-11-01' }],
      monthlyBudgets: { '2026-11': 5000 }
    });
    expect(state.expenses).toHaveLength(1);
    expect(state.income[0].category).toBe('Pocket Money');
    expect(state.userPreferences.onboardingCompleted).toBe(true);
  });
});
