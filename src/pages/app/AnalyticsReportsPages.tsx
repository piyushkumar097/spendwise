import { useMemo, useState } from 'react';
import { Download, Printer, TrendingDown, TrendingUp } from 'lucide-react';
import { ChartCanvas } from '../../components/charts/ChartCanvas';
import { Badge, Card } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import {
  calculateBudgetUsagePercent,
  calculateRemainingBudget,
  calculateSavingsRate,
  filterByMonth,
  formatMoney,
  formatMonthName,
  getCategoryBreakdown,
  getCurrentMonthString,
  getLastNMonths,
  getMonthlyExpensesTotal,
  getMonthlyIncomeTotal,
  subtractMoney
} from '../../lib/calculations';
import { CHART_PALETTE } from '../../lib/constants';
import { buildTransactionsCsv, downloadTextFile } from '../../lib/csv';

export function AnalyticsPage() {
  useDocumentMeta({ title: 'Analytics — SpendWise', description: 'Visual spending trends, category shares, cashflow, and savings analytics.', noindex: true });

  const { workspace } = useAuth();
  const { theme } = useTheme();
  const currency = workspace.userPreferences.currency;
  const [month, setMonth] = useState(getCurrentMonthString());

  const textColor = theme === 'dark' ? '#cbd5e1' : '#334155';
  const gridColor = theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';

  const past6 = useMemo(() => getLastNMonths(month, 6), [month]);
  const catBreakdown = useMemo(() => getCategoryBreakdown(workspace.expenses, month, currency), [workspace.expenses, month, currency]);

  const monthlyIncomeSeries = useMemo(() => past6.map((m) => getMonthlyIncomeTotal(workspace.income, m, currency)), [past6, workspace.income, currency]);
  const monthlyExpenseSeries = useMemo(() => past6.map((m) => getMonthlyExpensesTotal(workspace.expenses, m, currency)), [past6, workspace.expenses, currency]);
  const savingsRateSeries = useMemo(
    () => past6.map((_, idx) => calculateSavingsRate(monthlyIncomeSeries[idx], monthlyExpenseSeries[idx])),
    [past6, monthlyIncomeSeries, monthlyExpenseSeries]
  );

  const monthLabels = past6.map((m) => formatMonthName(m).split(' ')[0].slice(0, 3) + ' ' + m.slice(2, 4));
  const catEntries = Object.entries(catBreakdown).sort((a, b) => b[1] - a[1]);

  const currentSpent = getMonthlyExpensesTotal(workspace.expenses, month, currency);
  const currentIncome = getMonthlyIncomeTotal(workspace.income, month, currency);
  const currentBudget = Number(workspace.monthlyBudgets[month]) || 0;
  const prevSpent = monthlyExpenseSeries[monthlyExpenseSeries.length - 2] || 0;

  const cashflowChart = useMemo(() => ({
    type: 'bar' as const,
    data: {
      labels: monthLabels,
      datasets: [
        { label: 'Income', data: monthlyIncomeSeries, backgroundColor: '#059669', borderRadius: 5 },
        { label: 'Expenses', data: monthlyExpenseSeries, backgroundColor: '#d97706', borderRadius: 5 }
      ]
    },
    options: {
      plugins: { legend: { labels: { color: textColor } } },
      scales: {
        x: { ticks: { color: textColor }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
      }
    }
  }), [monthLabels, monthlyIncomeSeries, monthlyExpenseSeries, textColor, gridColor]);

  const categoryChart = useMemo(() => {
    if (catEntries.length === 0) return null;
    return {
      type: (catEntries.length > 5 ? 'bar' : 'doughnut') as 'bar' | 'doughnut',
      data: {
        labels: catEntries.map(([k]) => k),
        datasets: [
          {
            label: 'Spent',
            data: catEntries.map(([, v]) => v),
            backgroundColor: CHART_PALETTE.slice(0, catEntries.length),
            borderWidth: catEntries.length > 5 ? 0 : 2,
            borderColor: theme === 'dark' ? '#111827' : '#ffffff'
          }
        ]
      },
      options: {
        plugins: { legend: { position: 'bottom' as const, labels: { color: textColor } } }
      }
    };
  }, [catEntries, theme, textColor]);

  const savingsTrendChart = useMemo(() => ({
    type: 'line' as const,
    data: {
      labels: monthLabels,
      datasets: [
        {
          label: 'Savings Rate (%)',
          data: savingsRateSeries,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.14)',
          fill: true,
          tension: 0.3
        }
      ]
    },
    options: {
      plugins: { legend: { labels: { color: textColor } } },
      scales: {
        x: { ticks: { color: textColor }, grid: { display: false } },
        y: { ticks: { color: textColor }, grid: { color: gridColor } }
      }
    }
  }), [monthLabels, savingsRateSeries, textColor, gridColor]);

  const catPlanned = workspace.categoryBudgets[month] || {};
  const capCategories = Array.from(new Set([...Object.keys(catPlanned), ...Object.keys(catBreakdown)]));
  const capCompareChart = useMemo(() => {
    if (capCategories.length === 0) return null;
    return {
      type: 'bar' as const,
      data: {
        labels: capCategories,
        datasets: [
          { label: 'Planned Cap', data: capCategories.map((c) => catPlanned[c] || 0), backgroundColor: '#60a5fa', borderRadius: 4 },
          { label: 'Actual Spent', data: capCategories.map((c) => catBreakdown[c] || 0), backgroundColor: '#f59e0b', borderRadius: 4 }
        ]
      },
      options: {
        plugins: { legend: { labels: { color: textColor } } },
        scales: {
          x: { ticks: { color: textColor } },
          y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
        }
      }
    };
  }, [capCategories, catPlanned, catBreakdown, textColor, gridColor]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Visual Analytics &amp; Insights</h1>
          <p className="t-secondary">All charts and insights calculate directly from your authenticated transactions.</p>
        </div>
        <Input type="month" aria-label="Analysis month" value={month} onChange={(e) => setMonth(e.target.value || getCurrentMonthString())} style={{ width: 'auto', minHeight: 38 }} />
      </div>

      {/* Real Calculated Insights */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: '1rem' }}>
        <Card padding="1.15rem">
          <span className="t-label">Top Category ({formatMonthName(month)})</span>
          <div className="t-card" style={{ marginTop: '0.35rem' }}>{catEntries[0]?.[0] || 'No expenses yet'}</div>
          <p className="t-caption" style={{ marginTop: '0.2rem' }}>
            {catEntries[0] ? `${formatMoney(catEntries[0][1], currency)} (${currentSpent > 0 ? Math.round((catEntries[0][1] / currentSpent) * 100) : 0}% of spend)` : 'Record expenses to unlock breakdown.'}
          </p>
        </Card>
        <Card padding="1.15rem">
          <span className="t-label">Month-over-Month Change</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.35rem' }}>
            {currentSpent <= prevSpent ? <TrendingDown size={18} className="text-success" /> : <TrendingUp size={18} className="text-warning" />}
            <span className="t-money" style={{ fontWeight: 700, fontSize: '1.15rem' }}>
              {formatMoney(Math.abs(currentSpent - prevSpent), currency)}
            </span>
          </div>
          <p className="t-caption" style={{ marginTop: '0.2rem' }}>
            {prevSpent === 0 ? 'No prior-month spend to compare' : currentSpent <= prevSpent ? 'Lower than prior month' : 'Higher than prior month'}
          </p>
        </Card>
        <Card padding="1.15rem">
          <span className="t-label">Savings Rate</span>
          <div className="t-money text-info" style={{ fontWeight: 700, fontSize: '1.35rem', marginTop: '0.35rem' }}>
            {calculateSavingsRate(currentIncome, currentSpent)}%
          </div>
          <p className="t-caption" style={{ marginTop: '0.2rem' }}>
            Net {formatMoney(subtractMoney(currentIncome, currentSpent, currency), currency)}
          </p>
        </Card>
        <Card padding="1.15rem">
          <span className="t-label">Budget Utilization</span>
          <div className="t-money" style={{ fontWeight: 700, fontSize: '1.35rem', marginTop: '0.35rem' }}>
            {currentBudget > 0 ? `${calculateBudgetUsagePercent(currentBudget, currentSpent)}%` : 'Unset'}
          </div>
          <p className="t-caption" style={{ marginTop: '0.2rem' }}>
            {currentBudget > 0 ? `${formatMoney(calculateRemainingBudget(currentBudget, currentSpent, currency), currency)} remaining` : 'Set a monthly budget in Budgets'}
          </p>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '1.25rem' }}>
        <Card padding="1.35rem">
          <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Income vs Expenses (6 Months)</h2>
          <ChartCanvas
            config={cashflowChart}
            height={270}
            ariaLabel="6 month income vs expenses bar chart"
            summaryText="Six-month cashflow comparison"
            tableRows={monthLabels.map((lbl, idx) => ({
              label: lbl,
              values: [
                { series: 'Income', value: formatMoney(monthlyIncomeSeries[idx], currency) },
                { series: 'Expenses', value: formatMoney(monthlyExpenseSeries[idx], currency) }
              ]
            }))}
          />
        </Card>

        <Card padding="1.35rem">
          <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Category Breakdown ({formatMonthName(month)})</h2>
          <ChartCanvas
            config={categoryChart}
            height={270}
            ariaLabel="Category spending breakdown"
            summaryText="Expense share by category"
            emptyMessage={`No expenses recorded for ${formatMonthName(month)}.`}
            tableRows={catEntries.map(([cat, val]) => ({
              label: cat,
              values: [{ series: 'Spent', value: formatMoney(val, currency) }]
            }))}
          />
        </Card>

        <Card padding="1.35rem">
          <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Savings Rate Trend (%)</h2>
          <ChartCanvas
            config={savingsTrendChart}
            height={270}
            ariaLabel="6 month savings rate line chart"
            summaryText="Monthly savings rate percentage over 6 months"
            tableRows={monthLabels.map((lbl, idx) => ({
              label: lbl,
              values: [{ series: 'Savings Rate', value: `${savingsRateSeries[idx]}%` }]
            }))}
          />
        </Card>

        <Card padding="1.35rem">
          <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Category Budget Cap vs Actual</h2>
          <ChartCanvas
            config={capCompareChart}
            height={270}
            ariaLabel="Category budget vs actual comparison"
            summaryText="Category caps compared with actual spending"
            emptyMessage="Add category caps or expenses to view comparisons."
            tableRows={capCategories.map((c) => ({
              label: c,
              values: [
                { series: 'Planned Cap', value: formatMoney(catPlanned[c] || 0, currency) },
                { series: 'Actual', value: formatMoney(catBreakdown[c] || 0, currency) }
              ]
            }))}
          />
        </Card>
      </div>
    </div>
  );
}

export function ReportsPage() {
  useDocumentMeta({ title: 'Financial Reports — SpendWise', description: 'Generate printable and CSV financial reports.', noindex: true });

  const { workspace } = useAuth();
  const currency = workspace.userPreferences.currency;
  const [scope, setScope] = useState<'monthly' | 'yearly'>('monthly');
  const [month, setMonth] = useState(getCurrentMonthString());
  const [year, setYear] = useState(getCurrentMonthString().slice(0, 4));

  const reportData = useMemo(() => {
    const prefix = scope === 'monthly' ? month : year;
    const exp = filterByMonth(workspace.expenses, prefix).filter((e) => (e.currency || currency) === currency);
    const inc = filterByMonth(workspace.income, prefix).filter((i) => (i.currency || currency) === currency);
    const totalSpent = exp.reduce((s, e) => s + e.amount, 0);
    const totalIncome = inc.reduce((s, i) => s + i.amount, 0);
    const byCat: Record<string, number> = {};
    for (const e of exp) byCat[e.category] = (byCat[e.category] || 0) + e.amount;
    const budget = scope === 'monthly' ? Number(workspace.monthlyBudgets[month]) || 0 : 0;

    return { prefix, exp, inc, totalSpent, totalIncome, byCat: Object.entries(byCat).sort((a, b) => b[1] - a[1]), budget };
  }, [scope, month, year, workspace.expenses, workspace.income, workspace.monthlyBudgets, currency]);

  const exportReportCsv = () => {
    const csv = buildTransactionsCsv(reportData.exp, reportData.inc, currency);
    downloadTextFile(`SpendWise_Report_${reportData.prefix}.csv`, csv);
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Financial Reports &amp; Statements</h1>
          <p className="t-secondary">Generate clean CSV exports or print-ready PDF statements.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <Select
            aria-label="Report scope"
            value={scope}
            onChange={(e) => setScope(e.target.value as 'monthly' | 'yearly')}
            options={[
              { value: 'monthly', label: 'Monthly Statement' },
              { value: 'yearly', label: 'Yearly Statement' }
            ]}
            style={{ width: 'auto', minHeight: 38 }}
          />
          {scope === 'monthly' ? (
            <Input type="month" aria-label="Statement month" value={month} onChange={(e) => setMonth(e.target.value || getCurrentMonthString())} style={{ width: 'auto', minHeight: 38 }} />
          ) : (
            <Input type="number" aria-label="Statement year" min="2000" max="2100" value={year} onChange={(e) => setYear(e.target.value)} style={{ width: 100, minHeight: 38 }} />
          )}
          <Button variant="outline" size="sm" leftIcon={<Download size={14} />} onClick={exportReportCsv}>
            Export CSV
          </Button>
          <Button size="sm" leftIcon={<Printer size={14} />} onClick={() => window.print()}>
            Print / Save PDF
          </Button>
        </div>
      </div>

      <Card padding="1.75rem">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <Badge variant="brand">SpendWise Statement</Badge>
            <h2 className="t-page" style={{ marginTop: '0.5rem' }}>
              {scope === 'monthly' ? formatMonthName(month) : `Annual Report ${year}`}
            </h2>
            <p className="t-caption">Prepared for {workspace.userPreferences.userName} · Currency: {currency}</p>
          </div>
          <div className="t-caption t-money">Generated: {new Date().toLocaleDateString()}</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="sw-card" style={{ padding: '1rem' }}>
            <span className="t-label">Total Income</span>
            <div className="t-money text-success" style={{ fontSize: '1.35rem', fontWeight: 700 }}>{formatMoney(reportData.totalIncome, currency)}</div>
          </div>
          <div className="sw-card" style={{ padding: '1rem' }}>
            <span className="t-label">Total Expenses</span>
            <div className="t-money text-warning" style={{ fontSize: '1.35rem', fontWeight: 700 }}>{formatMoney(reportData.totalSpent, currency)}</div>
          </div>
          <div className="sw-card" style={{ padding: '1rem' }}>
            <span className="t-label">Net Savings</span>
            <div className="t-money" style={{ fontSize: '1.35rem', fontWeight: 700 }}>
              {formatMoney(subtractMoney(reportData.totalIncome, reportData.totalSpent, currency), currency)}
            </div>
          </div>
          {scope === 'monthly' && (
            <div className="sw-card" style={{ padding: '1rem' }}>
              <span className="t-label">Budget Variance</span>
              <div className="t-money" style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                {reportData.budget > 0 ? formatMoney(calculateRemainingBudget(reportData.budget, reportData.totalSpent, currency), currency) : 'Unset'}
              </div>
            </div>
          )}
        </div>

        <h3 className="t-card" style={{ marginBottom: '0.65rem' }}>Category Performance</h3>
        {reportData.byCat.length === 0 ? (
          <p className="t-secondary">No expenses recorded in this reporting period.</p>
        ) : (
          <div className="sw-table-wrap">
            <table className="sw-table">
              <thead>
                <tr><th>Category</th><th style={{ textAlign: 'right' }}>Spent</th><th style={{ textAlign: 'right' }}>Share</th></tr>
              </thead>
              <tbody>
                {reportData.byCat.map(([cat, amt]) => (
                  <tr key={cat}>
                    <td style={{ fontWeight: 600 }}>{cat}</td>
                    <td className="t-money" style={{ textAlign: 'right' }}>{formatMoney(amt, currency)}</td>
                    <td className="t-money" style={{ textAlign: 'right' }}>{reportData.totalSpent > 0 ? `${Math.round((amt / reportData.totalSpent) * 100)}%` : '0%'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
