import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { ChartCanvas } from '../../components/charts/ChartCanvas';
import { Badge, Card, ProgressBar } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { CurrencyInput, Input, Select } from '../../components/ui/FormControls';
import { ConfirmDialog, Dialog } from '../../components/ui/Overlays';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import {
  calculateBudgetUsagePercent,
  calculateProjectedMonthlySpend,
  calculateRemainingBudget,
  formatMoney,
  formatMonthName,
  getBudgetStatus,
  getCategoryBreakdown,
  getCurrentMonthString,
  getMonthlyExpensesTotal,
  getPreviousMonth,
  getTodayString
} from '../../lib/calculations';
import {
  DEFAULT_CATEGORY_COLORS,
  INCOME_SOURCES,
  STANDARD_CATEGORIES,
  STUDENT_CATEGORIES
} from '../../lib/constants';
import type { BudgetPeriodType, BudgetPlan } from '../../types/finance';

export function BudgetsPage() {
  useDocumentMeta({ title: 'Budgets & Caps — SpendWise', description: 'Monthly, weekly, annual, and category budgets vs actual spending.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const { theme } = useTheme();
  const prefs = workspace.userPreferences;
  const currency = prefs.currency;

  const [month, setMonth] = useState(getCurrentMonthString());
  const [monthlyInput, setMonthlyInput] = useState(String(workspace.monthlyBudgets[getCurrentMonthString()] || ''));
  const [catSelect, setCatSelect] = useState(() => (prefs.studentMode ? STUDENT_CATEGORIES[0] : STANDARD_CATEGORIES[0]));
  const [catAmount, setCatAmount] = useState('');

  // Extended period budgets (weekly, annual, custom, rollover)
  const [extraModalOpen, setExtraModalOpen] = useState(false);
  const [extraPeriodType, setExtraPeriodType] = useState<BudgetPeriodType>('weekly');
  const [extraLabel, setExtraLabel] = useState('');
  const [extraAmount, setExtraAmount] = useState('');
  const [extraRollover, setExtraRollover] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set([...(prefs.studentMode ? STUDENT_CATEGORIES : STANDARD_CATEGORIES), ...workspace.customCategories])),
    [prefs.studentMode, workspace.customCategories]
  );

  const plannedBudget = Number(workspace.monthlyBudgets[month]) || 0;
  const actualSpent = getMonthlyExpensesTotal(workspace.expenses, month, currency);
  const remaining = calculateRemainingBudget(plannedBudget, actualSpent, currency);
  const usagePct = calculateBudgetUsagePercent(plannedBudget, actualSpent);
  const status = getBudgetStatus(usagePct, plannedBudget, prefs.warningThreshold, prefs.dangerThreshold);
  const projected = calculateProjectedMonthlySpend(actualSpent, month, getTodayString(), currency);

  const prevMonth = getPreviousMonth(month);
  const prevBudget = Number(workspace.monthlyBudgets[prevMonth]) || 0;
  const prevSpent = getMonthlyExpensesTotal(workspace.expenses, prevMonth, currency);

  const catPlanned = workspace.categoryBudgets[month] || {};
  const catActual = getCategoryBreakdown(workspace.expenses, month, currency);
  const allCats = Array.from(new Set([...Object.keys(catPlanned), ...Object.keys(catActual)]));

  const handleSaveMonthly = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(monthlyInput);
    if (!Number.isFinite(val) || val < 0) return;
    updateWorkspace((prev) => ({
      ...prev,
      monthlyBudgets: { ...prev.monthlyBudgets, [month]: Number(val.toFixed(2)) }
    }), `Monthly budget updated for ${formatMonthName(month)}`);
  };

  const handleSaveCategoryCap = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(catAmount);
    if (!catSelect || !Number.isFinite(val) || val <= 0) return;
    updateWorkspace((prev) => ({
      ...prev,
      categoryBudgets: {
        ...prev.categoryBudgets,
        [month]: { ...(prev.categoryBudgets[month] || {}), [catSelect]: Number(val.toFixed(2)) }
      }
    }), `Cap saved for ${catSelect}`);
    setCatAmount('');
  };

  const removeCategoryCap = (cat: string) => {
    updateWorkspace((prev) => {
      const nextMonthCaps = { ...(prev.categoryBudgets[month] || {}) };
      delete nextMonthCaps[cat];
      return {
        ...prev,
        categoryBudgets: { ...prev.categoryBudgets, [month]: nextMonthCaps }
      };
    }, `Removed cap for ${cat}`);
  };

  const createExtraBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(extraAmount);
    if (!extraLabel.trim() || !Number.isFinite(val) || val <= 0) return;
    const plan: BudgetPlan = {
      id: `bud_${Date.now()}`,
      periodType: extraPeriodType,
      periodKey: extraLabel.trim().toLowerCase().replace(/\s+/g, '-'),
      label: extraLabel.trim(),
      amount: Number(val.toFixed(2)),
      currency,
      rolloverEnabled: extraRollover,
      rolloverAmount: extraRollover && prevBudget > prevSpent ? Number((prevBudget - prevSpent).toFixed(2)) : 0
    };
    updateWorkspace((prev) => ({ ...prev, budgets: [plan, ...prev.budgets] }), 'Custom budget period added');
    setExtraModalOpen(false);
    setExtraLabel('');
    setExtraAmount('');
  };

  const textColor = theme === 'dark' ? '#cbd5e1' : '#334155';
  const chartConfig = useMemo(() => ({
    type: 'bar' as const,
    data: {
      labels: ['Planned Monthly Budget', 'Actual Spent', 'Projected End-of-Month'],
      datasets: [
        {
          label: currency,
          data: [plannedBudget, actualSpent, projected],
          backgroundColor: ['#2563eb', status === 'danger' ? '#dc2626' : '#059669', '#d97706'],
          borderRadius: 6
        }
      ]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: textColor } },
        y: { beginAtZero: true, ticks: { color: textColor } }
      }
    }
  }), [plannedBudget, actualSpent, projected, status, currency, textColor]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Budgets &amp; Variance Planner</h1>
          <p className="t-secondary">Planned spending caps are strictly separated from cash income balances.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <Input
            type="month"
            aria-label="Budget month"
            value={month}
            onChange={(e) => {
              const nextM = e.target.value || getCurrentMonthString();
              setMonth(nextM);
              setMonthlyInput(String(workspace.monthlyBudgets[nextM] || ''));
            }}
            style={{ width: 'auto', minHeight: 38 }}
          />
          <Button size="sm" variant="outline" leftIcon={<Plus size={14} />} onClick={() => setExtraModalOpen(true)}>
            Weekly / Annual / Rollover
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem' }}>
        <Card padding="1.2rem">
          <span className="t-label">Allocated Budget</span>
          <div className="t-money" style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--brand-secondary)', marginTop: '0.35rem' }}>{formatMoney(plannedBudget, currency)}</div>
          <span className="t-caption">Prev month: {formatMoney(prevBudget, currency)}</span>
        </Card>
        <Card padding="1.2rem">
          <span className="t-label">Amount Spent</span>
          <div className="t-money text-warning" style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.35rem' }}>{formatMoney(actualSpent, currency)}</div>
          <span className="t-caption">Projected: {formatMoney(projected, currency)}</span>
        </Card>
        <Card padding="1.2rem">
          <span className="t-label">Remaining Budget</span>
          <div className={`t-money ${remaining >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.35rem' }}>
            {formatMoney(remaining, currency)}
          </div>
          <span className="t-caption">{remaining < 0 ? 'Overspent variance' : 'Available to spend'}</span>
        </Card>
        <Card padding="1.2rem">
          <span className="t-label">Utilization</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem' }}>
            <span className="t-money" style={{ fontSize: '1.45rem', fontWeight: 700 }}>{usagePct}%</span>
            <Badge variant={status === 'danger' ? 'danger' : status === 'warning' ? 'warning' : 'success'}>
              {status === 'danger' ? 'Exceeded' : status === 'warning' ? 'Warning' : 'Safe'}
            </Badge>
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            <ProgressBar value={usagePct} max={100} status={status} label="Budget utilization" height={8} />
          </div>
        </Card>
      </div>

      {/* Monthly & Category Allocators */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '1.25rem' }}>
        <Card padding="1.35rem">
          <h2 className="t-card">Set Monthly Spending Limit</h2>
          <p className="t-caption" style={{ marginTop: '0.25rem', marginBottom: '1rem' }}>
            Formula: <code>Remaining = Monthly Budget − Expenses ({formatMonthName(month)})</code>
          </p>
          <form onSubmit={handleSaveMonthly} style={{ display: 'grid', gap: '0.85rem' }}>
            <CurrencyInput label="Monthly limit" currency={currency} min="0" value={monthlyInput} onChange={(e) => setMonthlyInput(e.target.value)} placeholder="e.g. 12000" />
            <Button type="submit">Save Monthly Limit</Button>
          </form>

          {workspace.budgets.length > 0 && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <h3 className="t-label" style={{ marginBottom: '0.65rem' }}>Custom / Weekly / Annual Budgets</h3>
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                {workspace.budgets.map((b) => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.8rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{b.label} <Badge>{b.periodType}</Badge></div>
                      {b.rolloverEnabled && <div className="t-caption">Rollover enabled (+{formatMoney(b.rolloverAmount || 0, b.currency)})</div>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="t-money" style={{ fontWeight: 700 }}>{formatMoney(b.amount, b.currency)}</span>
                      <Button size="sm" variant="ghost" aria-label={`Delete ${b.label}`} onClick={() => updateWorkspace((p) => ({ ...p, budgets: p.budgets.filter((x) => x.id !== b.id) }))}>
                        <Trash2 size={14} className="text-danger" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card padding="1.35rem">
          <h2 className="t-card">Category-Wise Caps ({formatMonthName(month)})</h2>
          <p className="t-caption" style={{ marginTop: '0.25rem', marginBottom: '1rem' }}>
            Assign granular caps to spot category overspends early.
          </p>
          <form onSubmit={handleSaveCategoryCap} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 130px), 1fr))', gap: '0.6rem', alignItems: 'end', marginBottom: '1rem' }}>
            <Select label="Category" value={catSelect} onChange={(e) => setCatSelect(e.target.value)} options={categories.map((c) => ({ value: c, label: c }))} />
            <CurrencyInput label="Cap" currency={currency} value={catAmount} onChange={(e) => setCatAmount(e.target.value)} placeholder="2000" />
            <Button type="submit">Save</Button>
          </form>

          {allCats.length === 0 ? (
            <p className="t-secondary">No category caps or spending recorded for {formatMonthName(month)} yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.55rem' }}>
              {allCats.map((cat) => {
                const cap = catPlanned[cat] || 0;
                const spent = catActual[cat] || 0;
                const over = cap > 0 && spent > cap;
                return (
                  <div key={cat} style={{ padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: cap > 0 ? '0.35rem' : 0 }}>
                      <span style={{ fontWeight: 600, fontSize: '0.86rem' }}>{cat}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="t-money" style={{ fontSize: '0.84rem' }}>
                          {formatMoney(spent, currency)} {cap > 0 ? `/ ${formatMoney(cap, currency)}` : '(No cap)'}
                        </span>
                        {cap > 0 && <Badge variant={over ? 'danger' : 'success'}>{over ? 'Over' : 'OK'}</Badge>}
                        {cap > 0 && (
                          <button type="button" aria-label={`Remove cap for ${cat}`} onClick={() => removeCategoryCap(cat)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)' }}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    {cap > 0 && <ProgressBar value={spent} max={cap} status={over ? 'danger' : 'safe'} label={`${cat} budget`} height={6} />}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Budget vs Actual Chart */}
      <Card padding="1.35rem">
        <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Planned vs Actual vs Projected ({formatMonthName(month)})</h2>
        <ChartCanvas
          config={chartConfig}
          height={260}
          ariaLabel="Budget vs actual vs projected spending bar chart"
          summaryText={`Planned ${formatMoney(plannedBudget, currency)}, Actual ${formatMoney(actualSpent, currency)}, Projected ${formatMoney(projected, currency)}`}
          tableRows={[
            { label: 'Planned Monthly Budget', values: [{ series: currency, value: formatMoney(plannedBudget, currency) }] },
            { label: 'Actual Spent', values: [{ series: currency, value: formatMoney(actualSpent, currency) }] },
            { label: 'Projected End of Month', values: [{ series: currency, value: formatMoney(projected, currency) }] }
          ]}
        />
      </Card>

      <Dialog
        open={extraModalOpen}
        onClose={() => setExtraModalOpen(false)}
        title="Add Weekly, Annual, or Custom Budget"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setExtraModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="extra-budget-form">Create Budget</Button>
          </>
        }
      >
        <form id="extra-budget-form" onSubmit={createExtraBudget} style={{ display: 'grid', gap: '0.85rem' }}>
          <Select
            label="Period type"
            value={extraPeriodType}
            onChange={(e) => setExtraPeriodType(e.target.value as BudgetPeriodType)}
            options={[
              { value: 'weekly', label: 'Weekly Budget' },
              { value: 'annual', label: 'Annual Budget' },
              { value: 'custom', label: 'Custom Event / Project Budget' }
            ]}
          />
          <Input label="Budget label" required value={extraLabel} onChange={(e) => setExtraLabel(e.target.value)} placeholder="e.g. Week 4 Groceries, 2026 Annual Travel" />
          <CurrencyInput label="Budget amount" currency={currency} required value={extraAmount} onChange={(e) => setExtraAmount(e.target.value)} />
          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.85rem' }}>
            <input type="checkbox" checked={extraRollover} onChange={(e) => setExtraRollover(e.target.checked)} />
            <span>Roll over unused balance from previous month</span>
          </label>
        </form>
      </Dialog>
    </div>
  );
}

export function CategoriesPage() {
  useDocumentMeta({ title: 'Categories — SpendWise', description: 'Manage expense categories, student mode sets, income sources, icons, and colors.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const prefs = workspace.userPreferences;
  const [newExpCat, setNewExpCat] = useState('');
  const [newIncSrc, setNewIncSrc] = useState('');
  const [newColor, setNewColor] = useState('#059669');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const builtInExpenses = prefs.studentMode ? STUDENT_CATEGORIES : STANDARD_CATEGORIES;

  const addExpenseCat = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newExpCat.trim();
    if (!name) return;
    if ([...builtInExpenses, ...workspace.customCategories].some((c) => c.toLowerCase() === name.toLowerCase())) return;
    updateWorkspace((prev) => ({
      ...prev,
      customCategories: [...prev.customCategories, name],
      categoryMetadata: { ...prev.categoryMetadata, [name]: { icon: 'tag', color: newColor } }
    }), `Added category "${name}"`);
    setNewExpCat('');
  };

  const addIncomeSource = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newIncSrc.trim();
    if (!name) return;
    if ([...INCOME_SOURCES, ...workspace.customIncomeSources].some((c) => c.toLowerCase() === name.toLowerCase())) return;
    updateWorkspace((prev) => ({
      ...prev,
      customIncomeSources: [...prev.customIncomeSources, name]
    }), `Added income source "${name}"`);
    setNewIncSrc('');
  };

  const submitRename = (e: React.FormEvent) => {
    e.preventDefault();
    const nextName = renameDraft.trim();
    if (!renaming || !nextName || nextName === renaming) return;
    updateWorkspace((prev) => ({
      ...prev,
      customCategories: prev.customCategories.map((c) => (c === renaming ? nextName : c)),
      expenses: prev.expenses.map((ex) => (ex.category === renaming ? { ...ex, category: nextName } : ex))
    }), `Renamed "${renaming}" to "${nextName}"`);
    setRenaming(null);
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Categories &amp; Income Sources</h1>
          <p className="t-secondary">Organize built-in and custom categories. Active mode: <strong>{prefs.studentMode ? 'Student Mode' : 'Standard Mode'}</strong></p>
        </div>
        <Button
          variant={prefs.studentMode ? 'primary' : 'outline'}
          onClick={() =>
            updateWorkspace((prev) => ({
              ...prev,
              userPreferences: { ...prev.userPreferences, studentMode: !prev.userPreferences.studentMode }
            }), `Student Mode ${!prefs.studentMode ? 'enabled' : 'disabled'}`)
          }
        >
          Student Mode: {prefs.studentMode ? 'ON' : 'OFF'}
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '1.25rem' }}>
        <Card padding="1.35rem">
          <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Custom Expense Categories</h2>
          <form onSubmit={addExpenseCat} style={{ display: 'flex', gap: '0.5rem', alignItems: 'end', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 160 }}>
              <Input label="Category name" value={newExpCat} onChange={(e) => setNewExpCat(e.target.value)} placeholder="e.g. Gym, Pet Care, Cloud Tools" />
            </div>
            <div className="sw-field" style={{ width: 62 }}>
              <label className="sw-label" htmlFor="cat-color">Color</label>
              <input id="cat-color" type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} style={{ height: 44, width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-strong)', background: 'var(--bg-surface)', cursor: 'pointer' }} />
            </div>
            <Button type="submit" leftIcon={<Plus size={14} />}>Add</Button>
          </form>

          <div style={{ display: 'grid', gap: '0.45rem', marginBottom: '1.25rem' }}>
            {workspace.customCategories.length === 0 ? (
              <p className="t-caption">No custom expense categories created yet.</p>
            ) : (
              workspace.customCategories.map((cat) => {
                const color = workspace.categoryMetadata[cat]?.color || DEFAULT_CATEGORY_COLORS[cat] || '#059669';
                const inUse = workspace.expenses.some((e) => e.category === cat);
                return (
                  <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: color }} aria-hidden="true" />
                      {cat}
                    </span>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <Button size="sm" variant="ghost" aria-label={`Rename ${cat}`} onClick={() => { setRenaming(cat); setRenameDraft(cat); }}><Edit3 size={14} /></Button>
                      <Button size="sm" variant="ghost" aria-label={`Delete ${cat}`} disabled={inUse} title={inUse ? 'In use by existing expenses' : 'Delete'} onClick={() => setDeleting(cat)}>
                        <Trash2 size={14} className="text-danger" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <h3 className="t-label" style={{ marginBottom: '0.5rem' }}>Built-in Expense Categories</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {builtInExpenses.map((c) => <Badge key={c}>{c}</Badge>)}
          </div>
        </Card>

        <Card padding="1.35rem">
          <h2 className="t-card" style={{ marginBottom: '0.75rem' }}>Income Sources</h2>
          <form onSubmit={addIncomeSource} style={{ display: 'flex', gap: '0.5rem', alignItems: 'end', marginBottom: '1rem' }}>
            <div style={{ flex: 1 }}>
              <Input label="Custom income source" value={newIncSrc} onChange={(e) => setNewIncSrc(e.target.value)} placeholder="e.g. Consulting, Dividends" />
            </div>
            <Button type="submit" variant="secondary" leftIcon={<Plus size={14} />}>Add</Button>
          </form>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
            {INCOME_SOURCES.map((s) => <Badge key={s} variant="success">{s}</Badge>)}
            {workspace.customIncomeSources.map((s) => (
              <Badge key={s} variant="brand">
                {s}{' '}
                <button
                  type="button"
                  aria-label={`Remove ${s}`}
                  onClick={() => updateWorkspace((p) => ({ ...p, customIncomeSources: p.customIncomeSources.filter((x) => x !== s) }))}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', marginLeft: 4 }}
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        </Card>
      </div>

      <Dialog
        open={Boolean(renaming)}
        onClose={() => setRenaming(null)}
        title={`Rename Category "${renaming}"`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRenaming(null)}>Cancel</Button>
            <Button type="submit" form="rename-cat-form">Save Name</Button>
          </>
        }
      >
        <form id="rename-cat-form" onSubmit={submitRename}>
          <Input label="New category name" required value={renameDraft} onChange={(e) => setRenameDraft(e.target.value)} />
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            updateWorkspace((p) => ({ ...p, customCategories: p.customCategories.filter((c) => c !== deleting) }), `Removed "${deleting}"`);
          }
          setDeleting(null);
        }}
        title="Delete Custom Category"
        message={`Delete custom category "${deleting}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
