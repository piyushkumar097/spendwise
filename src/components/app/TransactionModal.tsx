import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '../ui/Button';
import { CurrencyInput, DatePicker, Input, Select, Textarea } from '../ui/FormControls';
import { Dialog } from '../ui/Overlays';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../ui/Feedback';
import {
  CURRENCIES,
  INCOME_SOURCES,
  PAYMENT_METHODS,
  STANDARD_CATEGORIES,
  STUDENT_CATEGORIES
} from '../../lib/constants';
import { getTodayString, roundMoney } from '../../lib/calculations';
import { uploadReceiptFile } from '../../lib/dataRepository';
import type { CurrencyCode, TransactionRecord, TransactionType } from '../../types/finance';

export function TransactionModal({
  open,
  onClose,
  initialType = 'expense',
  editingRecord
}: {
  open: boolean;
  onClose: () => void;
  initialType?: TransactionType;
  editingRecord?: TransactionRecord | null;
}) {
  const { workspace, updateWorkspace, supabase, user } = useAuth();
  const { pushToast } = useToast();
  const prefs = workspace.userPreferences;

  const [type, setType] = useState<TransactionType>(initialType);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(prefs.currency);
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(getTodayString());
  const [accountId, setAccountId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [merchant, setMerchant] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expenseCategories = Array.from(
    new Set([...(prefs.studentMode ? STUDENT_CATEGORIES : STANDARD_CATEGORIES), ...workspace.customCategories])
  );
  const incomeCategories = Array.from(new Set([...INCOME_SOURCES, ...workspace.customIncomeSources]));
  const availableCategories = type === 'expense' ? expenseCategories : incomeCategories;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setReceiptFile(null);
    if (editingRecord) {
      setType(editingRecord.type);
      setDescription(editingRecord.description);
      setAmount(String(editingRecord.amount));
      setCurrency(editingRecord.currency || prefs.currency);
      setCategory(editingRecord.category);
      setDate(editingRecord.date);
      setAccountId(editingRecord.accountId || '');
      setPaymentMethod(editingRecord.paymentMethod || 'UPI');
      setMerchant(editingRecord.merchant || '');
      setNotes(editingRecord.notes || '');
    } else {
      setType(initialType);
      setDescription('');
      setAmount('');
      setCurrency(prefs.currency);
      setCategory(initialType === 'expense' ? expenseCategories[0] : incomeCategories[0]);
      setDate(getTodayString());
      setAccountId(workspace.accounts.find((a) => !a.isArchived)?.id || '');
      setPaymentMethod('UPI');
      setMerchant('');
      setNotes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingRecord, initialType]);

  useEffect(() => {
    if (!availableCategories.includes(category)) {
      setCategory(availableCategories[0] || 'Other');
    }
  }, [type, availableCategories, category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number(amount);
    if (!description.trim()) return setError('Description is required.');
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return setError('Amount must be greater than zero.');
    if (!date) return setError('Please select a valid date.');

    setSubmitting(true);
    try {
      let receiptPath = editingRecord?.receiptPath;
      let receiptName = editingRecord?.receiptName;

      if (receiptFile && supabase && user) {
        try {
          const uploaded = await uploadReceiptFile(supabase, user.id, receiptFile);
          receiptPath = uploaded.path;
          receiptName = uploaded.name;
        } catch (uploadErr) {
          pushToast({
            variant: 'warning',
            title: 'Receipt upload skipped',
            description: uploadErr instanceof Error ? uploadErr.message : 'Ensure the receipts storage bucket migration is applied.'
          });
        }
      }

      const record: TransactionRecord = {
        id: editingRecord?.id || `${type === 'expense' ? 'exp' : 'inc'}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type,
        amount: roundMoney(parsedAmount, currency),
        currency,
        category: category || 'Other',
        description: description.trim(),
        date,
        accountId: accountId || undefined,
        paymentMethod,
        merchant: merchant.trim() || undefined,
        notes: notes.trim() || undefined,
        receiptPath,
        receiptName,
        createdAt: editingRecord?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      updateWorkspace((prev) => {
        const withoutOldExpenses = prev.expenses.filter((x) => x.id !== record.id);
        const withoutOldIncome = prev.income.filter((x) => x.id !== record.id);
        if (record.type === 'expense') {
          return { ...prev, expenses: [record, ...withoutOldExpenses], income: withoutOldIncome };
        }
        return { ...prev, income: [record, ...withoutOldIncome], expenses: withoutOldExpenses };
      }, editingRecord ? 'Transaction updated' : `${type === 'expense' ? 'Expense' : 'Income'} recorded`);

      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editingRecord ? 'Edit Transaction' : type === 'expense' ? 'Record Expense' : 'Record Income'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" form="sw-tx-form" loading={submitting}>
            {editingRecord ? 'Save Changes' : 'Save Transaction'}
          </Button>
        </>
      }
    >
      <form id="sw-tx-form" onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.95rem' }}>
        {!editingRecord && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <Button
              type="button"
              variant={type === 'expense' ? 'primary' : 'outline'}
              onClick={() => setType('expense')}
            >
              Expense
            </Button>
            <Button
              type="button"
              variant={type === 'income' ? 'secondary' : 'outline'}
              onClick={() => setType('income')}
            >
              Income
            </Button>
          </div>
        )}

        <Input
          label="Description"
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={type === 'expense' ? 'e.g. Lunch, Metro Card, Textbook' : 'e.g. Monthly Salary, Freelance Invoice'}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '0.85rem' }}>
          <CurrencyInput
            label="Amount"
            currency={currency}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
          <Select
            label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            options={Object.values(CURRENCIES).map((c) => ({ value: c.code, label: `${c.code} (${c.symbol})` }))}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <Select
            label={type === 'expense' ? 'Category' : 'Income Source'}
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={availableCategories.map((c) => ({ value: c, label: c }))}
          />
          <DatePicker label="Transaction Date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <Select
            label="Payment Method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          />
          <Select
            label="Account (Optional)"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            options={[
              { value: '', label: 'Unassigned' },
              ...workspace.accounts.filter((a) => !a.isArchived).map((a) => ({ value: a.id, label: `${a.name} (${a.currency})` }))
            ]}
          />
        </div>

        <Input
          label={type === 'expense' ? 'Merchant / Payee (Optional)' : 'Payer / Client (Optional)'}
          value={merchant}
          onChange={(e) => setMerchant(e.target.value)}
          placeholder={type === 'expense' ? 'e.g. Local Cafe, Metro Rail' : 'e.g. Employer or Client Name'}
        />

        <Textarea label="Notes (Optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Additional context…" />

        <div className="sw-field">
          <label className="sw-label" htmlFor="sw-receipt-input">Optional Receipt (JPG, PNG, WebP, PDF · max 5MB)</label>
          <label
            htmlFor="sw-receipt-input"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 0.85rem',
              border: '1px dashed var(--border-strong)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              fontSize: '0.84rem',
              color: 'var(--text-secondary)'
            }}
          >
            <Upload size={16} aria-hidden="true" />
            <span>{receiptFile ? receiptFile.name : editingRecord?.receiptName ? `Attached: ${editingRecord.receiptName}` : 'Choose receipt file…'}</span>
          </label>
          <input
            id="sw-receipt-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="sr-only"
            onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
          />
        </div>

        {error && (
          <div role="alert" className="sw-error-text" style={{ padding: '0.65rem', background: 'var(--color-danger-soft)', borderRadius: 'var(--radius-sm)' }}>
            {error}
          </div>
        )}
      </form>
    </Dialog>
  );
}
