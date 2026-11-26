import React, { useState } from 'react';
import { Archive, Edit3, Landmark, Pause, Play, Plus, RefreshCw, Repeat, Target, Trash2 } from 'lucide-react';
import { Badge, Card, ProgressBar } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { CurrencyInput, DatePicker, Input, Select, Textarea } from '../../components/ui/FormControls';
import { ConfirmDialog, Dialog } from '../../components/ui/Overlays';
import { EmptyState } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import {
  addMoney,
  collectDueRecurringTransactions,
  computeAccountBalance,
  formatDisplayDate,
  formatMoney,
  getTodayString,
  roundMoney
} from '../../lib/calculations';
import {
  CURRENCIES,
  INCOME_SOURCES,
  PAYMENT_METHODS,
  STANDARD_CATEGORIES,
  STUDENT_CATEGORIES
} from '../../lib/constants';
import type {
  AccountItem,
  AccountType,
  CurrencyCode,
  FinancialGoal,
  RecurringFrequency,
  RecurringRule,
  TransactionType
} from '../../types/finance';

export function GoalsPage() {
  useDocumentMeta({ title: 'Financial Goals — SpendWise', description: 'Track savings targets, emergency funds, and milestones.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const currency = workspace.userPreferences.currency;

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FinancialGoal | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Emergency Fund');
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');

  const [contribGoal, setContribGoal] = useState<FinancialGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribNote, setContribNote] = useState('');
  const [deletingGoal, setDeletingGoal] = useState<FinancialGoal | null>(null);

  const openCreate = (g?: FinancialGoal) => {
    if (g) {
      setEditingGoal(g);
      setTitle(g.title);
      setCategory(g.category);
      setTargetAmount(String(g.targetAmount));
      setDeadline(g.deadline || '');
      setNotes(g.notes || '');
    } else {
      setEditingGoal(null);
      setTitle('');
      setCategory('Emergency Fund');
      setTargetAmount('');
      setDeadline('');
      setNotes('');
    }
    setGoalModalOpen(true);
  };

  const saveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount);
    if (!title.trim() || !Number.isFinite(target) || target <= 0) return;

    if (editingGoal) {
      updateWorkspace((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === editingGoal.id
            ? { ...g, title: title.trim(), category, targetAmount: roundMoney(target, g.currency), deadline: deadline || undefined, notes: notes.trim() || undefined, updatedAt: new Date().toISOString() }
            : g
        )
      }), 'Goal updated');
    } else {
      const next: FinancialGoal = {
        id: `goal_${Date.now()}`,
        title: title.trim(),
        category,
        targetAmount: roundMoney(target, currency),
        currentAmount: 0,
        currency,
        deadline: deadline || undefined,
        notes: notes.trim() || undefined,
        contributions: [],
        createdAt: new Date().toISOString()
      };
      updateWorkspace((prev) => ({ ...prev, goals: [next, ...prev.goals] }), `Goal "${next.title}" created`);
    }
    setGoalModalOpen(false);
  };

  const submitContribution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const val = Number(contribAmount);
    if (!Number.isFinite(val) || val <= 0) return;

    updateWorkspace((prev) => {
      const nextGoals = prev.goals.map((g) => {
        if (g.id !== contribGoal.id) return g;
        const nextTotal = addMoney(g.currentAmount, val, g.currency);
        return {
          ...g,
          currentAmount: nextTotal,
          contributions: [
            { id: `gc_${Date.now()}`, amount: roundMoney(val, g.currency), date: getTodayString(), note: contribNote.trim() || undefined },
            ...g.contributions
          ],
          updatedAt: new Date().toISOString()
        };
      });

      const updated = nextGoals.find((g) => g.id === contribGoal.id);
      const notifications = [...prev.notifications];
      if (updated && updated.currentAmount >= updated.targetAmount && prev.userPreferences.notifications.goalMilestones) {
        notifications.unshift({
          id: `notif_goal_${Date.now()}`,
          type: 'goal_milestone',
          title: `Goal reached: ${updated.title}`,
          message: `You achieved 100% of your ${formatMoney(updated.targetAmount, updated.currency)} target.`,
          severity: 'success',
          actionUrl: '/app/goals',
          read: false,
          createdAt: new Date().toISOString()
        });
      }
      return { ...prev, goals: nextGoals, notifications };
    }, 'Contribution recorded');

    setContribGoal(null);
    setContribAmount('');
    setContribNote('');
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Financial Goals</h1>
          <p className="t-secondary">Track savings milestones for emergencies, education, travel, or hardware upgrades.</p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={() => openCreate()}>New Goal</Button>
      </div>

      {workspace.goals.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Target size={22} />}
            title="No goals yet"
            description="Create a target like Emergency Fund, New Laptop, or Tuition Buffer and log contributions as you save."
            action={<Button size="sm" onClick={() => openCreate()}>Create your first goal</Button>}
          />
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '1.25rem' }}>
          {workspace.goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
            return (
              <Card key={g.id} padding="1.35rem" style={{ display: 'grid', gap: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <Badge variant={pct >= 100 ? 'success' : 'brand'}>{g.category}</Badge>
                    <h2 className="t-card" style={{ marginTop: '0.45rem' }}>{g.title}</h2>
                    {g.deadline && <div className="t-caption">Target date: {formatDisplayDate(g.deadline)}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: '0.2rem' }}>
                    <Button size="sm" variant="ghost" aria-label={`Edit ${g.title}`} onClick={() => openCreate(g)}><Edit3 size={14} /></Button>
                    <Button size="sm" variant="ghost" aria-label={`Delete ${g.title}`} onClick={() => setDeletingGoal(g)}><Trash2 size={14} className="text-danger" /></Button>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <span className="t-money" style={{ fontWeight: 700 }}>{formatMoney(g.currentAmount, g.currency)}</span>
                    <span className="t-money t-caption">of {formatMoney(g.targetAmount, g.currency)} ({pct}%)</span>
                  </div>
                  <ProgressBar value={pct} max={100} status={pct >= 100 ? 'safe' : 'brand'} label={`${g.title} progress`} />
                </div>

                {g.notes && <p className="t-caption">{g.notes}</p>}

                <Button size="sm" variant="outline" leftIcon={<Plus size={14} />} onClick={() => { setContribGoal(g); setContribAmount(''); setContribNote(''); }}>
                  Record Contribution
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit Financial Goal' : 'Create Financial Goal'}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setGoalModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="goal-form">Save Goal</Button>
          </>
        }
      >
        <form id="goal-form" onSubmit={saveGoal} style={{ display: 'grid', gap: '0.85rem' }}>
          <Input label="Goal title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Emergency Fund, New Laptop" />
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: 'Emergency Fund', label: 'Emergency Fund' },
              { value: 'Education', label: 'Education' },
              { value: 'Travel / Vacation', label: 'Travel / Vacation' },
              { value: 'Gadgets / Equipment', label: 'Gadgets / Equipment' },
              { value: 'Savings Target', label: 'Savings Target' }
            ]}
          />
          <CurrencyInput label="Target amount" currency={currency} required value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} />
          <DatePicker label="Deadline (Optional)" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          <Textarea label="Notes (Optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </form>
      </Dialog>

      <Dialog
        open={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={`Add to ${contribGoal?.title || 'Goal'}`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setContribGoal(null)}>Cancel</Button>
            <Button type="submit" form="contrib-form">Record Contribution</Button>
          </>
        }
      >
        <form id="contrib-form" onSubmit={submitContribution} style={{ display: 'grid', gap: '0.85rem' }}>
          <CurrencyInput label="Contribution amount" currency={contribGoal?.currency || currency} required value={contribAmount} onChange={(e) => setContribAmount(e.target.value)} />
          <Input label="Note (Optional)" value={contribNote} onChange={(e) => setContribNote(e.target.value)} placeholder="e.g. November savings transfer" />
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={() => {
          if (deletingGoal) updateWorkspace((p) => ({ ...p, goals: p.goals.filter((x) => x.id !== deletingGoal.id) }), 'Goal deleted');
          setDeletingGoal(null);
        }}
        title="Delete Goal"
        message={`Delete goal "${deletingGoal?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}

export function RecurringPage() {
  useDocumentMeta({ title: 'Recurring Transactions — SpendWise', description: 'Automate recurring expenses and income schedules safely without duplicates.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const prefs = workspace.userPreferences;
  const currency = prefs.currency;

  const [modalOpen, setModalOpen] = useState(false);
  const [type, setType] = useState<TransactionType>('expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Bills');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [intervalDays, setIntervalDays] = useState('14');
  const [nextOccurrence, setNextOccurrence] = useState(getTodayString());
  const [endDate, setEndDate] = useState('');
  const [deleting, setDeleting] = useState<RecurringRule | null>(null);

  const cats = type === 'expense'
    ? Array.from(new Set([...(prefs.studentMode ? STUDENT_CATEGORIES : STANDARD_CATEGORIES), ...workspace.customCategories]))
    : Array.from(new Set([...INCOME_SOURCES, ...workspace.customIncomeSources]));

  const createRule = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(amount);
    if (!description.trim() || !Number.isFinite(val) || val <= 0 || !nextOccurrence) return;

    const rule: RecurringRule = {
      id: `rec_${Date.now()}`,
      type,
      description: description.trim(),
      amount: roundMoney(val, currency),
      currency,
      category: cats.includes(category) ? category : cats[0],
      paymentMethod: PAYMENT_METHODS[0],
      frequency,
      intervalDays: frequency === 'custom' ? Math.max(1, Number(intervalDays) || 14) : undefined,
      nextOccurrence,
      endDate: endDate || undefined,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    updateWorkspace((prev) => {
      const combinedRules = [rule, ...prev.recurringRules];
      const out = collectDueRecurringTransactions(combinedRules, prev.expenses, prev.income);
      return {
        ...prev,
        recurringRules: out.updatedRules,
        expenses: [...out.newExpenses, ...prev.expenses],
        income: [...out.newIncome, ...prev.income]
      };
    }, 'Recurring schedule created');
    setModalOpen(false);
    setDescription('');
    setAmount('');
  };

  const runDueNow = () => {
    updateWorkspace((prev) => {
      const out = collectDueRecurringTransactions(prev.recurringRules, prev.expenses, prev.income);
      return {
        ...prev,
        recurringRules: out.updatedRules,
        expenses: [...out.newExpenses, ...prev.expenses],
        income: [...out.newIncome, ...prev.income]
      };
    }, 'Checked and posted any due recurring transactions');
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Recurring Transactions</h1>
          <p className="t-secondary">Duplicate-protected schedules that post automatically when due dates arrive.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="outline" leftIcon={<RefreshCw size={15} />} onClick={runDueNow}>Post Due Now</Button>
          <Button leftIcon={<Plus size={15} />} onClick={() => setModalOpen(true)}>New Schedule</Button>
        </div>
      </div>

      {workspace.recurringRules.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Repeat size={22} />}
            title="No recurring rules yet"
            description="Schedule monthly rent, hostel fees, streaming subscriptions, or salary inflows."
            action={<Button size="sm" onClick={() => setModalOpen(true)}>Create Schedule</Button>}
          />
        </Card>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {workspace.recurringRules.map((r) => (
            <Card key={r.id} padding="1rem 1.25rem" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700 }}>{r.description}</span>
                  <Badge variant={r.type === 'income' ? 'success' : 'warning'}>{r.type}</Badge>
                  <Badge variant={r.status === 'active' ? 'brand' : 'neutral'}>{r.status}</Badge>
                </div>
                <div className="t-caption" style={{ marginTop: '0.25rem' }}>
                  {r.category} · Every {r.frequency === 'custom' ? `${r.intervalDays} days` : r.frequency} · Next: {formatDisplayDate(r.nextOccurrence)}
                  {r.endDate ? ` · Ends ${formatDisplayDate(r.endDate)}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span className={`t-money ${r.type === 'income' ? 'text-success' : 'text-warning'}`} style={{ fontWeight: 700 }}>
                  {r.type === 'income' ? '+' : '-'}{formatMoney(r.amount, r.currency)}
                </span>
                {r.status !== 'completed' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        recurringRules: prev.recurringRules.map((x) =>
                          x.id === r.id ? { ...x, status: x.status === 'active' ? 'paused' : 'active' } : x
                        )
                      }))
                    }
                    leftIcon={r.status === 'active' ? <Pause size={13} /> : <Play size={13} />}
                  >
                    {r.status === 'active' ? 'Pause' : 'Resume'}
                  </Button>
                )}
                <Button size="sm" variant="ghost" aria-label={`Delete ${r.description}`} onClick={() => setDeleting(r)}>
                  <Trash2 size={15} className="text-danger" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Recurring Rule"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="rec-form">Create Schedule</Button>
          </>
        }
      >
        <form id="rec-form" onSubmit={createRule} style={{ display: 'grid', gap: '0.85rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <Button type="button" variant={type === 'expense' ? 'primary' : 'outline'} onClick={() => setType('expense')}>Recurring Expense</Button>
            <Button type="button" variant={type === 'income' ? 'secondary' : 'outline'} onClick={() => setType('income')}>Recurring Income</Button>
          </div>
          <Input label="Description" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Hostel Rent, Broadband, Monthly Stipend" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <CurrencyInput label="Amount" currency={currency} required value={amount} onChange={(e) => setAmount(e.target.value)} />
            <Select label={type === 'expense' ? 'Category' : 'Source'} value={cats.includes(category) ? category : cats[0]} onChange={(e) => setCategory(e.target.value)} options={cats.map((c) => ({ value: c, label: c }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <Select
              label="Frequency"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
                { value: 'yearly', label: 'Yearly' },
                { value: 'custom', label: 'Custom Days' }
              ]}
            />
            {frequency === 'custom' && (
              <Input label="Every N days" type="number" min="1" value={intervalDays} onChange={(e) => setIntervalDays(e.target.value)} />
            )}
            <DatePicker label="Next / First Occurrence" required value={nextOccurrence} onChange={(e) => setNextOccurrence(e.target.value)} />
          </div>
          <DatePicker label="End Date (Optional)" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) updateWorkspace((p) => ({ ...p, recurringRules: p.recurringRules.filter((x) => x.id !== deleting.id) }), 'Schedule deleted');
          setDeleting(null);
        }}
        title="Delete Recurring Rule"
        message={`Delete recurring rule "${deleting?.description}"? Existing posted transactions remain intact.`}
        confirmLabel="Delete"
      />
    </div>
  );
}

export function AccountsPage() {
  useDocumentMeta({ title: 'Accounts & Wallets — SpendWise', description: 'Track bank accounts, cash, UPI, cards, and wallet balances.', noindex: true });

  const { workspace, updateWorkspace } = useAuth();
  const currency = workspace.userPreferences.currency;

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [accCurrency, setAccCurrency] = useState<CurrencyCode>(currency);
  const [openingBalance, setOpeningBalance] = useState('0');

  const createAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: AccountItem = {
      id: `acc_${Date.now()}`,
      name: name.trim(),
      type,
      currency: accCurrency,
      openingBalance: roundMoney(Number(openingBalance) || 0, accCurrency),
      createdAt: new Date().toISOString()
    };
    updateWorkspace((prev) => ({ ...prev, accounts: [...prev.accounts, item] }), `Added account "${item.name}"`);
    setModalOpen(false);
    setName('');
    setOpeningBalance('0');
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">Accounts &amp; Wallets</h1>
          <p className="t-secondary">Organize cash, bank accounts, UPI handles, and savings balances.</p>
        </div>
        <Button leftIcon={<Plus size={15} />} onClick={() => setModalOpen(true)}>Add Account</Button>
      </div>

      {workspace.accounts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Landmark size={22} />}
            title="No accounts added yet"
            description="Create accounts such as Cash Wallet, Primary Bank, or UPI to assign transactions and compute balances automatically."
            action={<Button size="sm" onClick={() => setModalOpen(true)}>Add Account</Button>}
          />
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1rem' }}>
          {workspace.accounts.map((acc) => {
            const bal = computeAccountBalance(acc, workspace.expenses, workspace.income);
            return (
              <Card key={acc.id} padding="1.25rem">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <Badge>{acc.type.toUpperCase()}</Badge>
                    <h2 className="t-card" style={{ marginTop: '0.45rem' }}>{acc.name}</h2>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={acc.isArchived ? `Unarchive ${acc.name}` : `Archive ${acc.name}`}
                    onClick={() =>
                      updateWorkspace((p) => ({
                        ...p,
                        accounts: p.accounts.map((a) => (a.id === acc.id ? { ...a, isArchived: !a.isArchived } : a))
                      }))
                    }
                  >
                    <Archive size={15} />
                  </Button>
                </div>
                <div className={`t-money ${bal >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.8rem' }}>
                  {formatMoney(bal, acc.currency)}
                </div>
                <div className="t-caption">Opening: {formatMoney(acc.openingBalance, acc.currency)} {acc.isArchived ? '· Archived' : ''}</div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Account / Wallet"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="acc-form">Save Account</Button>
          </>
        }
      >
        <form id="acc-form" onSubmit={createAccount} style={{ display: 'grid', gap: '0.85rem' }}>
          <Input label="Account name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. HDFC Savings, Cash Wallet, Campus UPI" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <Select
              label="Account type"
              value={type}
              onChange={(e) => setType(e.target.value as AccountType)}
              options={[
                { value: 'bank', label: 'Bank Account' },
                { value: 'upi', label: 'UPI' },
                { value: 'cash', label: 'Cash' },
                { value: 'card', label: 'Card' },
                { value: 'wallet', label: 'Digital Wallet' },
                { value: 'savings', label: 'Savings' }
              ]}
            />
            <Select
              label="Currency"
              value={accCurrency}
              onChange={(e) => setAccCurrency(e.target.value as CurrencyCode)}
              options={Object.values(CURRENCIES).map((c) => ({ value: c.code, label: c.code }))}
            />
          </div>
          <CurrencyInput label="Opening balance" currency={accCurrency} min="0" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} />
        </form>
      </Dialog>
    </div>
  );
}
