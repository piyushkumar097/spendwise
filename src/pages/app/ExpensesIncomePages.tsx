import { useMemo, useState } from 'react';
import { Edit3, Plus, Repeat, Trash2, Zap } from 'lucide-react';
import { Badge, Card } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import { DatePicker, SearchInput, Select } from '../../components/ui/FormControls';
import { ConfirmDialog } from '../../components/ui/Overlays';
import { EmptyState } from '../../components/ui/Feedback';
import { TransactionModal } from '../../components/app/TransactionModal';
import { useAuth } from '../../context/AuthContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import {
  formatDisplayDate,
  formatMoney,
  getCurrentMonthString,
  getMonthlyExpensesTotal,
  getMonthlyIncomeTotal,
  getTodayString,
  isDateInCurrentWeek,
  sumAmountsForCurrency
} from '../../lib/calculations';
import {
  INCOME_SOURCES,
  QUICK_ADD_PRESETS_BY_CURRENCY,
  STANDARD_CATEGORIES,
  STUDENT_CATEGORIES
} from '../../lib/constants';
import type { TransactionRecord } from '../../types/finance';

export function ExpensesPage() {
  useDocumentMeta({ title: 'Daily Expenses — SpendWise', description: 'Track daily expenses with quick-add presets and category filters.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const prefs = workspace.userPreferences;
  const currency = prefs.currency;
  const activeMonth = getCurrentMonthString();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [period, setPeriod] = useState<'all' | 'today' | 'week' | 'month'>('month');
  const [customDate, setCustomDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionRecord | null>(null);
  const [deleting, setDeleting] = useState<TransactionRecord | null>(null);

  const categories = useMemo(
    () => Array.from(new Set([...(prefs.studentMode ? STUDENT_CATEGORIES : STANDARD_CATEGORIES), ...workspace.customCategories])),
    [prefs.studentMode, workspace.customCategories]
  );

  const presets = QUICK_ADD_PRESETS_BY_CURRENCY[currency] || QUICK_ADD_PRESETS_BY_CURRENCY.INR;

  const quickAdd = (desc: string, amount: number, category: string) => {
    let finalCat = category;
    if (prefs.studentMode) {
      if (category === 'Food') finalCat = 'Food and Snacks';
      if (category === 'Education') finalCat = 'Books and Stationery';
    }
    const tx: TransactionRecord = {
      id: `quick_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'expense',
      amount,
      currency,
      category: finalCat,
      description: desc,
      date: getTodayString(),
      paymentMethod: 'Cash',
      notes: '1-tap quick expense',
      createdAt: new Date().toISOString()
    };
    updateWorkspace((prev) => ({ ...prev, expenses: [tx, ...prev.expenses] }), `Quick added ${desc} (${formatMoney(amount, currency)})`);
  };

  const todayStr = getTodayString();
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.expenses
      .filter((item) => {
        if (catFilter !== 'ALL' && item.category !== catFilter) return false;
        if (customDate && item.date !== customDate) return false;
        if (!customDate) {
          if (period === 'today' && item.date !== todayStr) return false;
          if (period === 'week' && !isDateInCurrentWeek(item.date)) return false;
          if (period === 'month' && !item.date.startsWith(activeMonth)) return false;
        }
        if (q) {
          const hit =
            item.description.toLowerCase().includes(q) ||
            (item.merchant || '').toLowerCase().includes(q) ||
            (item.notes || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [workspace.expenses, catFilter, customDate, period, todayStr, activeMonth, search]);

  const monthTotal = getMonthlyExpensesTotal(workspace.expenses, activeMonth, currency);

  const columns: DataColumn<TransactionRecord>[] = [
    { key: 'date', header: 'Date', sortValue: (r) => r.date, render: (r) => <span className="t-money">{formatDisplayDate(r.date)}</span> },
    {
      key: 'description',
      header: 'Expense',
      sortValue: (r) => r.description,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.description}</div>
          <div className="t-caption">{[r.merchant, r.paymentMethod, r.notes].filter(Boolean).join(' · ') || '—'}</div>
        </div>
      )
    },
    { key: 'category', header: 'Category', sortValue: (r) => r.category, render: (r) => <Badge>{r.category}</Badge> },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortValue: (r) => r.amount,
      render: (r) => <span className="t-money text-warning" style={{ fontWeight: 700 }}>{formatMoney(r.amount, r.currency)}</span>
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
          <Button size="sm" variant="ghost" aria-label={`Edit ${r.description}`} onClick={() => { setEditing(r); setModalOpen(true); }}><Edit3 size={15} /></Button>
          <Button size="sm" variant="ghost" aria-label={`Delete ${r.description}`} onClick={() => setDeleting(r)}><Trash2 size={15} className="text-danger" /></Button>
        </div>
      )
    }
  ];

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Daily Expense Tracker</h1>
          <p className="t-secondary">This month total: <strong className="t-money text-warning">{formatMoney(monthTotal, currency)}</strong></p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={() => { setEditing(null); setModalOpen(true); }}>
          Record Expense
        </Button>
      </div>

      {/* Quick Add Presets */}
      <Card padding="0.9rem 1.1rem" style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
        <span className="t-caption" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
          <Zap size={14} className="text-warning" aria-hidden="true" /> Quick add:
        </span>
        {presets.map((p) => (
          <Button key={p.label} size="sm" variant="outline" onClick={() => quickAdd(p.desc, p.amount, p.category)}>
            {p.label}
          </Button>
        ))}
      </Card>

      <Card padding="1rem">
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Search expense description, merchant, or notes…" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '0.65rem', alignItems: 'end' }}>
            <Select label="Category" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} options={[{ value: 'ALL', label: 'All Categories' }, ...categories.map((c) => ({ value: c, label: c }))]} />
            <Select
              label="Timeframe"
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
              options={[
                { value: 'month', label: 'This Month' },
                { value: 'today', label: 'Today Only' },
                { value: 'week', label: 'This Week' },
                { value: 'all', label: 'All Time' }
              ]}
            />
            <DatePicker label="Specific Date" value={customDate} onChange={(e) => setCustomDate(e.target.value)} />
            <Button variant="outline" onClick={() => { setSearch(''); setCatFilter('ALL'); setPeriod('month'); setCustomDate(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card padding="0" style={{ overflow: 'hidden' }}>
        <DataTable
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          emptyState={
            <EmptyState
              icon={<Plus size={22} />}
              title="No expenses matching filters"
              description="Use Quick Add above or click Record Expense to add your first entry."
              action={<Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }}>Record Expense</Button>}
            />
          }
          mobileCardRender={(r) => (
            <div className="sw-card" style={{ padding: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{r.description}</div>
                  <div className="t-caption">{formatDisplayDate(r.date)} · {r.category}</div>
                </div>
                <span className="t-money text-warning" style={{ fontWeight: 700 }}>{formatMoney(r.amount, r.currency)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem', marginTop: '0.45rem' }}>
                <Button size="sm" variant="ghost" onClick={() => { setEditing(r); setModalOpen(true); }}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => setDeleting(r)}>Delete</Button>
              </div>
            </div>
          )}
        />
      </Card>

      <TransactionModal open={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} initialType="expense" editingRecord={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            updateWorkspace((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== deleting.id) }), 'Expense deleted');
          }
          setDeleting(null);
        }}
        title="Delete Expense"
        message={deleting ? `Delete "${deleting.description}" (${formatMoney(deleting.amount, deleting.currency)})?` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}

export function IncomePage() {
  useDocumentMeta({ title: 'Income Management — SpendWise', description: 'Track salary, freelance, pocket money, scholarships, and recurring income.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const currency = workspace.userPreferences.currency;
  const activeMonth = getCurrentMonthString();

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionRecord | null>(null);
  const [deleting, setDeleting] = useState<TransactionRecord | null>(null);

  const sources = useMemo(() => Array.from(new Set([...INCOME_SOURCES, ...workspace.customIncomeSources])), [workspace.customIncomeSources]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.income
      .filter((item) => {
        if (sourceFilter !== 'ALL' && item.category !== sourceFilter) return false;
        if (q) {
          const hit = item.description.toLowerCase().includes(q) || (item.notes || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [workspace.income, sourceFilter, search]);

  const totalAllTime = sumAmountsForCurrency(workspace.income, currency, currency);
  const totalMonth = getMonthlyIncomeTotal(workspace.income, activeMonth, currency);

  const topSource = useMemo(() => {
    const map: Record<string, number> = {};
    for (const i of workspace.income) {
      if ((i.currency || currency) !== currency) continue;
      map[i.category] = (map[i.category] || 0) + i.amount;
    }
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    return entries[0]?.[0] || 'None';
  }, [workspace.income, currency]);

  const columns: DataColumn<TransactionRecord>[] = [
    { key: 'date', header: 'Date', sortValue: (r) => r.date, render: (r) => <span className="t-money">{formatDisplayDate(r.date)}</span> },
    {
      key: 'description',
      header: 'Description',
      sortValue: (r) => r.description,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span>{r.description}</span>
            {r.isRecurring && <Badge variant="info"><Repeat size={11} /> Recurring</Badge>}
          </div>
          {r.notes && <div className="t-caption">{r.notes}</div>}
        </div>
      )
    },
    { key: 'source', header: 'Source', sortValue: (r) => r.category, render: (r) => <Badge variant="success">{r.category}</Badge> },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortValue: (r) => r.amount,
      render: (r) => <span className="t-money text-success" style={{ fontWeight: 700 }}>+{formatMoney(r.amount, r.currency)}</span>
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
          <Button size="sm" variant="ghost" aria-label={`Edit ${r.description}`} onClick={() => { setEditing(r); setModalOpen(true); }}><Edit3 size={15} /></Button>
          <Button size="sm" variant="ghost" aria-label={`Delete ${r.description}`} onClick={() => setDeleting(r)}><Trash2 size={15} className="text-danger" /></Button>
        </div>
      )
    }
  ];

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Income Management</h1>
          <p className="t-secondary">Track salary, freelance earnings, pocket money, scholarships, and investments.</p>
        </div>
        <Button variant="secondary" leftIcon={<Plus size={16} />} onClick={() => { setEditing(null); setModalOpen(true); }}>
          Record Income
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem' }}>
        <Card padding="1.15rem">
          <span className="t-label">All-Time Income ({currency})</span>
          <div className="t-money text-success" style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.35rem' }}>{formatMoney(totalAllTime, currency)}</div>
        </Card>
        <Card padding="1.15rem">
          <span className="t-label">This Month</span>
          <div className="t-money text-success" style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.35rem' }}>{formatMoney(totalMonth, currency)}</div>
        </Card>
        <Card padding="1.15rem">
          <span className="t-label">Top Income Source</span>
          <div className="t-section" style={{ marginTop: '0.35rem' }}>{topSource}</div>
        </Card>
      </div>

      <Card padding="1rem">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.75rem', alignItems: 'end' }}>
          <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Search income description or notes…" />
          <Select label="Source" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} options={[{ value: 'ALL', label: 'All Sources' }, ...sources.map((s) => ({ value: s, label: s }))]} />
        </div>
      </Card>

      <Card padding="0" style={{ overflow: 'hidden' }}>
        <DataTable
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          emptyState={
            <EmptyState
              icon={<Plus size={22} />}
              title="No income records yet"
              description="Add salary, freelance invoices, scholarships, or pocket money."
              action={<Button size="sm" variant="secondary" onClick={() => { setEditing(null); setModalOpen(true); }}>Record Income</Button>}
            />
          }
          mobileCardRender={(r) => (
            <div className="sw-card" style={{ padding: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{r.description}</div>
                  <div className="t-caption">{formatDisplayDate(r.date)} · {r.category}</div>
                </div>
                <span className="t-money text-success" style={{ fontWeight: 700 }}>+{formatMoney(r.amount, r.currency)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem', marginTop: '0.45rem' }}>
                <Button size="sm" variant="ghost" onClick={() => { setEditing(r); setModalOpen(true); }}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => setDeleting(r)}>Delete</Button>
              </div>
            </div>
          )}
        />
      </Card>

      <TransactionModal open={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} initialType="income" editingRecord={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            updateWorkspace((prev) => ({ ...prev, income: prev.income.filter((i) => i.id !== deleting.id) }), 'Income entry removed');
          }
          setDeleting(null);
        }}
        title="Delete Income Record"
        message={deleting ? `Delete "${deleting.description}" (${formatMoney(deleting.amount, deleting.currency)})?` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}
