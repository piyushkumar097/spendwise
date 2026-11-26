import React, { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Eye,
  EyeOff,
  GraduationCap,
  Plus,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { Badge, Card, ProgressBar } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Overlays';
import { EmptyState } from '../../components/ui/Feedback';
import { CurrencyInput, Input } from '../../components/ui/FormControls';
import { useAuth } from '../../context/AuthContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import {
  calculateBudgetUsagePercent,
  calculateProjectedMonthlySpend,
  calculateRemainingBudget,
  calculateSavingsRate,
  computeAccountBalance,
  filterByMonth,
  formatDisplayDate,
  formatMoney,
  formatMonthName,
  getAverageDailySpending,
  getBudgetStatus,
  getCategoryBreakdown,
  getCurrentMonthString,
  getDistinctCurrencies,
  getHighestExpense,
  getMonthlyExpensesTotal,
  getMonthlyIncomeTotal,
  getPreviousMonth,
  getTodaySpending,
  getTodayString,
  getWeekSpending,
  subtractMoney
} from '../../lib/calculations';
import { DEFAULT_DASHBOARD_WIDGETS } from '../../lib/constants';
import type { DashboardWidgetId, TransactionType } from '../../types/finance';

const WIDGET_LABELS: Record<DashboardWidgetId, string> = {
  overview: 'Key Financial Metrics',
  budget_progress: 'Budget Progress & Projection',
  student_pocket: 'Student Pocket Money Card',
  spending_summaries: 'Daily / Weekly / Month Summaries',
  recent_transactions: 'Recent Transactions',
  top_categories: 'Top Spending Categories',
  upcoming_recurring: 'Upcoming Recurring Schedules',
  goals_progress: 'Financial Goals'
};

export function DashboardPage() {
  useDocumentMeta({ title: 'Dashboard — SpendWise', description: 'Live overview of your finances, budgets, goals, and spending pace.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const { openQuickTx } = useOutletContext<{ openQuickTx: (t: TransactionType) => void }>();

  const prefs = workspace.userPreferences;
  const currency = prefs.currency;
  const [activeMonth, setActiveMonth] = useState(getCurrentMonthString());
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState('');
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const todayStr = getTodayString();
  const prevMonth = getPreviousMonth(activeMonth);

  const metrics = useMemo(() => {
    const monthlyBudget = Number(workspace.monthlyBudgets[activeMonth]) || 0;
    const spent = getMonthlyExpensesTotal(workspace.expenses, activeMonth, currency);
    const income = getMonthlyIncomeTotal(workspace.income, activeMonth, currency);
    const prevSpent = getMonthlyExpensesTotal(workspace.expenses, prevMonth, currency);
    const prevIncome = getMonthlyIncomeTotal(workspace.income, prevMonth, currency);
    const remainingBudget = calculateRemainingBudget(monthlyBudget, spent, currency);
    const usagePct = calculateBudgetUsagePercent(monthlyBudget, spent);
    const status = getBudgetStatus(usagePct, monthlyBudget, prefs.warningThreshold, prefs.dangerThreshold);
    const monthlySavings = subtractMoney(income, spent, currency);
    const savingsRate = calculateSavingsRate(income, spent);
    const projectedSpend = calculateProjectedMonthlySpend(spent, activeMonth, todayStr, currency);
    const accountsTotal = workspace.accounts
      .filter((a) => !a.isArchived && a.currency === currency)
      .reduce((acc, a) => acc + computeAccountBalance(a, workspace.expenses, workspace.income), 0);

    const allCurrencies = getDistinctCurrencies([...workspace.expenses, ...workspace.income], currency);
    const otherCurrencies = allCurrencies.filter((c) => c !== currency);

    const catMap = getCategoryBreakdown(workspace.expenses, activeMonth, currency);
    const topCategories = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const recentTx = [
      ...workspace.expenses.map((e) => ({ ...e, type: 'expense' as const })),
      ...workspace.income.map((i) => ({ ...i, type: 'income' as const }))
    ]
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 6);

    const pocketMoneyIncome = filterByMonth(workspace.income, activeMonth)
      .filter((i) => (i.currency || currency) === currency && (i.category === 'Pocket Money' || i.category === 'Scholarship'))
      .reduce((sum, i) => sum + i.amount, 0);

    return {
      monthlyBudget,
      spent,
      income,
      prevSpent,
      prevIncome,
      remainingBudget,
      usagePct,
      status,
      monthlySavings,
      savingsRate,
      projectedSpend,
      accountsTotal,
      otherCurrencies,
      topCategories,
      recentTx,
      pocketMoneyIncome,
      todaySpent: getTodaySpending(workspace.expenses, todayStr, currency),
      weekSpent: getWeekSpending(workspace.expenses, currency),
      avgDaily: getAverageDailySpending(spent, activeMonth, todayStr, currency),
      highestExp: getHighestExpense(workspace.expenses, activeMonth, currency)
    };
  }, [workspace, activeMonth, prevMonth, currency, prefs.warningThreshold, prefs.dangerThreshold, todayStr]);

  const widgets = prefs.dashboardWidgets?.length ? prefs.dashboardWidgets : DEFAULT_DASHBOARD_WIDGETS;

  const moveWidget = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= widgets.length) return;
    const copy = [...widgets];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    updateWorkspace((prev) => ({
      ...prev,
      userPreferences: { ...prev.userPreferences, dashboardWidgets: copy }
    }));
  };

  const toggleWidget = (id: DashboardWidgetId) => {
    const copy = widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w));
    updateWorkspace((prev) => ({
      ...prev,
      userPreferences: { ...prev.userPreferences, dashboardWidgets: copy }
    }));
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(budgetDraft);
    if (!Number.isFinite(val) || val < 0) return;
    updateWorkspace((prev) => ({
      ...prev,
      monthlyBudgets: { ...prev.monthlyBudgets, [activeMonth]: Number(val.toFixed(2)) }
    }), `Budget saved for ${formatMonthName(activeMonth)}`);
    setBudgetModalOpen(false);
  };

  const renderWidget = (id: DashboardWidgetId) => {
    if (id === 'overview') {
      const expenseDelta = metrics.prevSpent > 0 ? Math.round(((metrics.spent - metrics.prevSpent) / metrics.prevSpent) * 100) : null;
      return (
        <div key={id} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '1rem' }}>
          <Card padding="1.25rem">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="t-label">Net Cashflow ({formatMonthName(activeMonth)})</span>
              <Wallet size={17} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
            </div>
            <div className={`t-money ${metrics.monthlySavings >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.4rem' }}>
              {formatMoney(metrics.monthlySavings, currency)}
            </div>
            <span className="t-caption">
              Savings rate: <strong className="t-money">{metrics.savingsRate}%</strong>
              {workspace.accounts.length > 0 && ` · Accounts: ${formatMoney(metrics.accountsTotal, currency)}`}
            </span>
          </Card>

          <Card padding="1.25rem">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="t-label">Total Income</span>
              <TrendingUp size={17} className="text-success" aria-hidden="true" />
            </div>
            <div className="t-money text-success" style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.4rem' }}>
              {formatMoney(metrics.income, currency)}
            </div>
            <span className="t-caption">
              {filterByMonth(workspace.income, activeMonth).length} entry(ies) · Prev: {formatMoney(metrics.prevIncome, currency)}
            </span>
          </Card>

          <Card padding="1.25rem">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="t-label">Total Expenses</span>
              <TrendingDown size={17} className="text-warning" aria-hidden="true" />
            </div>
            <div className="t-money text-warning" style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.4rem' }}>
              {formatMoney(metrics.spent, currency)}
            </div>
            <span className="t-caption">
              {filterByMonth(workspace.expenses, activeMonth).length} expense(s)
              {expenseDelta !== null && ` · ${expenseDelta >= 0 ? '+' : ''}${expenseDelta}% vs prev month`}
            </span>
          </Card>

          <Card padding="1.25rem">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="t-label">Available Budget</span>
              <Badge variant={metrics.status === 'danger' ? 'danger' : metrics.status === 'warning' ? 'warning' : 'success'}>
                {metrics.monthlyBudget > 0 ? `${metrics.usagePct}%` : 'Unset'}
              </Badge>
            </div>
            <div className={`t-money ${metrics.monthlyBudget > 0 && metrics.remainingBudget < 0 ? 'text-danger' : 'text-info'}`} style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: '0.4rem' }}>
              {metrics.monthlyBudget > 0 ? formatMoney(metrics.remainingBudget, currency) : formatMoney(0, currency)}
            </div>
            <span className="t-caption">
              {metrics.monthlyBudget > 0
                ? metrics.remainingBudget < 0
                  ? `Over budget by ${formatMoney(Math.abs(metrics.remainingBudget), currency)}`
                  : `Out of ${formatMoney(metrics.monthlyBudget, currency)} limit`
                : 'Set a monthly spending limit'}
            </span>
          </Card>
        </div>
      );
    }

    if (id === 'budget_progress') {
      return (
        <Card key={id} padding="1.35rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div>
              <h2 className="t-card">Monthly Budget Execution</h2>
              <p className="t-caption">
                Projected end-of-month spend at current pace: <strong className="t-money">{formatMoney(metrics.projectedSpend, currency)}</strong>
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Badge variant={metrics.status === 'danger' ? 'danger' : metrics.status === 'warning' ? 'warning' : 'success'}>
                {metrics.usagePct}% Used
              </Badge>
              <Button size="sm" variant="outline" onClick={() => { setBudgetDraft(String(metrics.monthlyBudget || '')); setBudgetModalOpen(true); }}>
                {metrics.monthlyBudget > 0 ? 'Adjust Budget' : 'Set Budget'}
              </Button>
            </div>
          </div>
          <ProgressBar
            value={metrics.usagePct}
            max={100}
            status={metrics.status}
            label={`Monthly budget usage ${metrics.usagePct}%`}
            height={12}
          />
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.65rem' }} className="t-caption">
            <span>Under {prefs.warningThreshold}%: Safe</span>
            <span>{prefs.warningThreshold}%–{prefs.dangerThreshold}%: Warning</span>
            <span>Over {prefs.dangerThreshold}%: Exceeded</span>
          </div>
        </Card>
      );
    }

    if (id === 'student_pocket') {
      if (!prefs.studentMode) return null;
      const pocketLeft = subtractMoney(metrics.pocketMoneyIncome, metrics.spent, currency);
      const ratio = metrics.pocketMoneyIncome > 0 ? Math.round((metrics.spent / metrics.pocketMoneyIncome) * 100) : 0;
      return (
        <Card key={id} padding="1.35rem" style={{ borderColor: 'var(--brand-primary-border)', background: 'var(--brand-primary-soft)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
            <GraduationCap size={20} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
            <div>
              <h2 className="t-card">Student Pocket Money Summary</h2>
              <p className="t-caption">Pocket money &amp; scholarships vs. recorded expenses</p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '0.75rem' }}>
            <div className="sw-card" style={{ padding: '0.85rem' }}>
              <span className="t-caption">Received</span>
              <div className="t-money text-success" style={{ fontWeight: 700, fontSize: '1.1rem' }}>{formatMoney(metrics.pocketMoneyIncome, currency)}</div>
            </div>
            <div className="sw-card" style={{ padding: '0.85rem' }}>
              <span className="t-caption">Spent</span>
              <div className="t-money text-warning" style={{ fontWeight: 700, fontSize: '1.1rem' }}>{formatMoney(metrics.spent, currency)}</div>
            </div>
            <div className="sw-card" style={{ padding: '0.85rem' }}>
              <span className="t-caption">Pocket Left</span>
              <div className={`t-money ${pocketLeft >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontWeight: 700, fontSize: '1.1rem' }}>{formatMoney(pocketLeft, currency)}</div>
            </div>
            <div className="sw-card" style={{ padding: '0.85rem' }}>
              <span className="t-caption">Spent Ratio</span>
              <div className="t-money" style={{ fontWeight: 700, fontSize: '1.1rem' }}>{ratio}%</div>
            </div>
          </div>
        </Card>
      );
    }

    if (id === 'spending_summaries') {
      return (
        <Card key={id} padding="1.35rem">
          <h2 className="t-card" style={{ marginBottom: '0.9rem' }}>Spending Pace Summaries</h2>
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {[
              { label: "Today's Spending", val: formatMoney(metrics.todaySpent, currency) },
              { label: "This Week's Spending", val: formatMoney(metrics.weekSpent, currency) },
              { label: 'Average Daily Spend', val: `${formatMoney(metrics.avgDaily, currency)} / day` },
              {
                label: 'Highest Single Expense',
                val: metrics.highestExp ? formatMoney(metrics.highestExp.amount, metrics.highestExp.currency) : formatMoney(0, currency),
                sub: metrics.highestExp ? `${metrics.highestExp.description} (${formatDisplayDate(metrics.highestExp.date)})` : 'None this month'
              }
            ].map((row) => (
              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.85rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{row.label}</div>
                  {row.sub && <div className="t-caption">{row.sub}</div>}
                </div>
                <span className="t-money" style={{ fontWeight: 700 }}>{row.val}</span>
              </div>
            ))}
          </div>
        </Card>
      );
    }

    if (id === 'recent_transactions') {
      return (
        <Card key={id} padding="1.35rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h2 className="t-card">Recent Transactions</h2>
            <Link to="/app/transactions" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--brand-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              View all <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {metrics.recentTx.length === 0 ? (
            <EmptyState
              icon={<Wallet size={22} />}
              title="No transactions yet"
              description="Record your first expense or income entry to populate your dashboard with real figures."
              action={<Button size="sm" leftIcon={<Plus size={14} />} onClick={() => openQuickTx('expense')}>Record first expense</Button>}
            />
          ) : (
            <div style={{ display: 'grid', gap: '0.55rem' }}>
              {metrics.recentTx.map((tx) => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0.8rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tx.description}</div>
                    <div className="t-caption">{formatDisplayDate(tx.date)} · {tx.category}</div>
                  </div>
                  <span className={`t-money ${tx.type === 'income' ? 'text-success' : 'text-warning'}`} style={{ fontWeight: 700, flexShrink: 0 }}>
                    {tx.type === 'income' ? '+' : '-'}{formatMoney(tx.amount, tx.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      );
    }

    if (id === 'top_categories') {
      return (
        <Card key={id} padding="1.35rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h2 className="t-card">Top Spending Categories</h2>
            <Link to="/app/analytics" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--brand-primary)' }}>Analytics →</Link>
          </div>
          {metrics.topCategories.length === 0 ? (
            <p className="t-secondary">No expense categories recorded for {formatMonthName(activeMonth)} yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {metrics.topCategories.map(([cat, val]) => {
                const pct = metrics.spent > 0 ? Math.round((val / metrics.spent) * 100) : 0;
                return (
                  <div key={cat}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.85rem' }}>
                      <span style={{ fontWeight: 600 }}>{cat}</span>
                      <span className="t-money">{formatMoney(val, currency)} ({pct}%)</span>
                    </div>
                    <ProgressBar value={pct} max={100} status="brand" label={`${cat} share`} height={7} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      );
    }

    if (id === 'upcoming_recurring') {
      const activeRules = workspace.recurringRules.filter((r) => r.status === 'active').slice(0, 4);
      return (
        <Card key={id} padding="1.35rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h2 className="t-card">Upcoming Recurring</h2>
            <Link to="/app/recurring" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--brand-primary)' }}>Manage →</Link>
          </div>
          {activeRules.length === 0 ? (
            <p className="t-secondary">No active recurring rules. Schedule rent, subscriptions, or salary in Recurring.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.55rem' }}>
              {activeRules.map((rule) => (
                <div key={rule.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{rule.description}</div>
                    <div className="t-caption">Next: {formatDisplayDate(rule.nextOccurrence)} · {rule.frequency}</div>
                  </div>
                  <span className="t-money" style={{ fontWeight: 700 }}>{formatMoney(rule.amount, rule.currency)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      );
    }

    if (id === 'goals_progress') {
      return (
        <Card key={id} padding="1.35rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h2 className="t-card">Financial Goals</h2>
            <Link to="/app/goals" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--brand-primary)' }}>Goals →</Link>
          </div>
          {workspace.goals.length === 0 ? (
            <p className="t-secondary">No savings goals created yet. Track an emergency fund or purchase target in Goals.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {workspace.goals.slice(0, 4).map((g) => {
                const pct = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
                return (
                  <div key={g.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.85rem' }}>
                      <span style={{ fontWeight: 600 }}>{g.title}</span>
                      <span className="t-money">{formatMoney(g.currentAmount, g.currency)} / {formatMoney(g.targetAmount, g.currency)}</span>
                    </div>
                    <ProgressBar value={pct} max={100} status={pct >= 100 ? 'safe' : 'brand'} label={`${g.title} progress`} height={7} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      );
    }

    return null;
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span className="t-label">Welcome back, {prefs.userName}</span>
          <h1 className="t-page" style={{ marginTop: '0.25rem' }}>Financial Dashboard</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Input
            type="month"
            aria-label="Viewing month"
            value={activeMonth}
            onChange={(e) => setActiveMonth(e.target.value || getCurrentMonthString())}
            style={{ minHeight: 38, width: 'auto' }}
          />
          <Button size="sm" variant="outline" leftIcon={<SlidersHorizontal size={14} />} onClick={() => setCustomizeOpen(true)}>
            Customize
          </Button>
          <Button size="sm" variant="secondary" leftIcon={<Plus size={14} />} onClick={() => openQuickTx('income')}>
            Income
          </Button>
          <Button size="sm" leftIcon={<Plus size={14} />} onClick={() => openQuickTx('expense')}>
            Expense
          </Button>
        </div>
      </div>

      {/* Budget Alert Banner */}
      {metrics.monthlyBudget > 0 && metrics.usagePct >= prefs.warningThreshold && (
        <div
          role="status"
          className="sw-card"
          style={{
            padding: '0.85rem 1.1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            background: metrics.status === 'danger' ? 'var(--color-danger-soft)' : 'var(--color-warning-soft)',
            borderColor: metrics.status === 'danger' ? 'var(--color-danger-border)' : 'var(--color-warning-border)',
            color: metrics.status === 'danger' ? 'var(--color-danger)' : 'var(--color-warning)'
          }}
        >
          <AlertTriangle size={18} aria-hidden="true" />
          <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>
            {metrics.status === 'danger'
              ? `Budget exceeded for ${formatMonthName(activeMonth)} by ${formatMoney(Math.abs(metrics.remainingBudget), currency)} (${metrics.usagePct}% used).`
              : `Warning: You have used ${metrics.usagePct}% of your planned budget for ${formatMonthName(activeMonth)}.`}
          </span>
        </div>
      )}

      {metrics.otherCurrencies.length > 0 && (
        <div role="note" className="sw-card" style={{ padding: '0.75rem 1rem', background: 'var(--color-info-soft)', borderColor: 'var(--color-info-border)' }}>
          <span className="t-caption" style={{ color: 'var(--color-info)', fontWeight: 600 }}>
            Multi-currency note: Dashboard totals above show only {currency} transactions. You also have entries in {metrics.otherCurrencies.join(', ')}, kept separate to prevent un-converted summing.
          </span>
        </div>
      )}

      {/* Render Customized Widgets */}
      <div style={{ display: 'grid', gap: '1.25rem' }}>
        {widgets.filter((w) => w.visible).map((w) => renderWidget(w.id))}
      </div>

      {/* Set Monthly Budget Modal */}
      <Dialog
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title={`Monthly Budget (${formatMonthName(activeMonth)})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setBudgetModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="dash-budget-form">Save Budget</Button>
          </>
        }
      >
        <form id="dash-budget-form" onSubmit={handleSaveBudget} style={{ display: 'grid', gap: '0.85rem' }}>
          <CurrencyInput
            label="Planned spending limit"
            currency={currency}
            min="0"
            value={budgetDraft}
            onChange={(e) => setBudgetDraft(e.target.value)}
            placeholder="e.g. 15000"
            hint="Enter 0 to clear the budget for this month."
          />
        </form>
      </Dialog>

      {/* Customize Widgets Modal */}
      <Dialog
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Dashboard Widgets"
        description="Show, hide, or reorder widgets using keyboard-accessible controls."
        footer={<Button onClick={() => setCustomizeOpen(false)}>Done</Button>}
      >
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          {widgets.map((w, idx) => (
            <div
              key={w.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0.65rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-subtle)'
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{WIDGET_LABELS[w.id]}</span>
              <div style={{ display: 'flex', gap: '0.3rem' }}>
                <Button size="sm" variant="ghost" aria-label={`Move ${WIDGET_LABELS[w.id]} up`} disabled={idx === 0} onClick={() => moveWidget(idx, -1)}>
                  <ArrowUp size={14} />
                </Button>
                <Button size="sm" variant="ghost" aria-label={`Move ${WIDGET_LABELS[w.id]} down`} disabled={idx === widgets.length - 1} onClick={() => moveWidget(idx, 1)}>
                  <ArrowDown size={14} />
                </Button>
                <Button size="sm" variant={w.visible ? 'primary' : 'outline'} onClick={() => toggleWidget(w.id)} aria-pressed={w.visible}>
                  {w.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
