import { useMemo, useState } from 'react';
import { Download, Edit3, Eye, FileSpreadsheet, Plus, Trash2, Upload } from 'lucide-react';
import { Badge, Card } from '../../components/ui/DataDisplay';
import { Button } from '../../components/ui/Button';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import { DatePicker, SearchInput, Select } from '../../components/ui/FormControls';
import { ConfirmDialog, Dialog, Drawer } from '../../components/ui/Overlays';
import { EmptyState, useToast } from '../../components/ui/Feedback';
import { TransactionModal } from '../../components/app/TransactionModal';
import { useAuth } from '../../context/AuthContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { formatDisplayDate, formatMoney, getTodayString } from '../../lib/calculations';
import { buildTransactionsCsv, downloadTextFile, parseTransactionsCsv, type ParsedCsvImportRow } from '../../lib/csv';
import { getReceiptSignedUrl } from '../../lib/dataRepository';
import { PAYMENT_METHODS, STANDARD_CATEGORIES, STUDENT_CATEGORIES, INCOME_SOURCES } from '../../lib/constants';
import type { TransactionRecord } from '../../types/finance';

export function TransactionsPage() {
  useDocumentMeta({ title: 'Transactions Ledger — SpendWise', description: 'Search, filter, import, export, and manage all transactions.', noindex: true });

  const { workspace, updateWorkspace, supabase } = useAuth();
  const { pushToast } = useToast();
  const prefs = workspace.userPreferences;

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'expense' | 'income'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionRecord | null>(null);
  const [viewing, setViewing] = useState<TransactionRecord | null>(null);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [deletingSingle, setDeletingSingle] = useState<TransactionRecord | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ParsedCsvImportRow[]>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  const allTransactions = useMemo(() => {
    return [
      ...workspace.expenses.map((e) => ({ ...e, type: 'expense' as const })),
      ...workspace.income.map((i) => ({ ...i, type: 'income' as const }))
    ].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [workspace.expenses, workspace.income]);

  const allCategories = useMemo(() => {
    return Array.from(
      new Set([
        ...(prefs.studentMode ? STUDENT_CATEGORIES : STANDARD_CATEGORIES),
        ...INCOME_SOURCES,
        ...workspace.customCategories,
        ...workspace.customIncomeSources,
        ...allTransactions.map((t) => t.category)
      ])
    );
  }, [prefs.studentMode, workspace.customCategories, workspace.customIncomeSources, allTransactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTransactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false;
      if (methodFilter !== 'ALL' && (tx.paymentMethod || '') !== methodFilter) return false;
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (q) {
        const hit =
          tx.description.toLowerCase().includes(q) ||
          (tx.merchant || '').toLowerCase().includes(q) ||
          (tx.notes || '').toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allTransactions, search, typeFilter, categoryFilter, methodFilter, dateFrom, dateTo]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (visibleIds: string[], checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      visibleIds.forEach((id) => {
        if (checked) next.add(id);
        else next.delete(id);
      });
      return next;
    });
  };

  const deleteByIds = (ids: Set<string>) => {
    updateWorkspace((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => !ids.has(e.id)),
      income: prev.income.filter((i) => !ids.has(i.id))
    }), `Deleted ${ids.size} transaction(s)`);
    setSelectedIds(new Set());
  };

  const handleOpenView = async (tx: TransactionRecord) => {
    setViewing(tx);
    setReceiptUrl(null);
    if (tx.receiptPath && supabase) {
      try {
        const url = await getReceiptSignedUrl(supabase, tx.receiptPath);
        setReceiptUrl(url);
      } catch {
        setReceiptUrl(null);
      }
    }
  };

  const handleExportCsv = () => {
    if (allTransactions.length === 0) {
      pushToast({ variant: 'warning', title: 'No transactions to export yet.' });
      return;
    }
    const csv = buildTransactionsCsv(workspace.expenses, workspace.income, prefs.currency);
    downloadTextFile(`SpendWise_Ledger_${getTodayString()}.csv`, csv);
    pushToast({ variant: 'success', title: `Exported ${allTransactions.length} transactions` });
  };

  const handleCsvFileChange = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    const parsed = parseTransactionsCsv(text, allTransactions, prefs.currency);
    setImportRows(parsed);
  };

  const confirmCsvImport = () => {
    const valid = importRows.filter((r) => !r.error && (!skipDuplicates || !r.isDuplicate));
    if (valid.length === 0) {
      pushToast({ variant: 'warning', title: 'No valid rows selected for import.' });
      return;
    }
    const newExpenses: TransactionRecord[] = [];
    const newIncome: TransactionRecord[] = [];
    for (const r of valid) {
      const rec: TransactionRecord = {
        id: `csv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${r.lineNumber}`,
        type: r.type,
        amount: r.amount,
        currency: r.currency,
        category: r.category,
        description: r.description,
        date: r.date,
        merchant: r.merchant,
        paymentMethod: r.paymentMethod,
        notes: r.notes,
        createdAt: new Date().toISOString()
      };
      if (rec.type === 'expense') newExpenses.push(rec);
      else newIncome.push(rec);
    }
    updateWorkspace((prev) => ({
      ...prev,
      expenses: [...newExpenses, ...prev.expenses],
      income: [...newIncome, ...prev.income]
    }), `Imported ${valid.length} transaction(s)`);
    setImportOpen(false);
    setImportRows([]);
  };

  const columns: DataColumn<TransactionRecord>[] = [
    {
      key: 'date',
      header: 'Date',
      sortValue: (r) => r.date,
      render: (r) => <span className="t-money">{formatDisplayDate(r.date)}</span>
    },
    {
      key: 'type',
      header: 'Type',
      sortValue: (r) => r.type,
      render: (r) => (
        <Badge variant={r.type === 'income' ? 'success' : 'warning'}>
          {r.type === 'income' ? 'Income' : 'Expense'}
        </Badge>
      )
    },
    {
      key: 'description',
      header: 'Description',
      sortValue: (r) => r.description,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.description}</div>
          {(r.merchant || r.notes) && (
            <div className="t-caption" style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {[r.merchant, r.notes].filter(Boolean).join(' · ')}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'category',
      header: 'Category',
      sortValue: (r) => r.category,
      render: (r) => <Badge>{r.category}</Badge>
    },
    {
      key: 'method',
      header: 'Method',
      sortValue: (r) => r.paymentMethod || '',
      render: (r) => <span className="t-caption">{r.paymentMethod || '—'}</span>
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortValue: (r) => r.amount,
      render: (r) => (
        <span className={`t-money ${r.type === 'income' ? 'text-success' : 'text-warning'}`} style={{ fontWeight: 700 }}>
          {r.type === 'income' ? '+' : '-'}{formatMoney(r.amount, r.currency)}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
          <Button size="sm" variant="ghost" aria-label={`Inspect ${r.description}`} onClick={() => void handleOpenView(r)}>
            <Eye size={15} />
          </Button>
          <Button size="sm" variant="ghost" aria-label={`Edit ${r.description}`} onClick={() => { setEditing(r); setModalOpen(true); }}>
            <Edit3 size={15} />
          </Button>
          <Button size="sm" variant="ghost" aria-label={`Delete ${r.description}`} onClick={() => setDeletingSingle(r)}>
            <Trash2 size={15} className="text-danger" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="t-page">All Transactions</h1>
          <p className="t-secondary">Search, filter, inspect receipts, bulk delete, or import/export CSV ledgers.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button variant="outline" size="sm" leftIcon={<Upload size={15} />} onClick={() => setImportOpen(true)}>
            Import CSV
          </Button>
          <Button variant="outline" size="sm" leftIcon={<Download size={15} />} onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button size="sm" leftIcon={<Plus size={15} />} onClick={() => { setEditing(null); setModalOpen(true); }}>
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card padding="1rem">
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            placeholder="Search by description, merchant, category, or notes…"
          />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '0.65rem', alignItems: 'end' }}>
            <Select
              label="Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'expense' | 'income')}
              options={[
                { value: 'ALL', label: 'All Types' },
                { value: 'expense', label: 'Expenses Only' },
                { value: 'income', label: 'Income Only' }
              ]}
            />
            <Select
              label="Category / Source"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              options={[{ value: 'ALL', label: 'All Categories' }, ...allCategories.map((c) => ({ value: c, label: c }))]}
            />
            <Select
              label="Method"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              options={[{ value: 'ALL', label: 'All Methods' }, ...PAYMENT_METHODS.map((m) => ({ value: m, label: m }))]}
            />
            <DatePicker label="From" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <DatePicker label="To" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setTypeFilter('ALL');
                setCategoryFilter('ALL');
                setMethodFilter('ALL');
                setDateFrom('');
                setDateTo('');
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {selectedIds.size > 0 && (
        <Card padding="0.75rem 1rem" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--brand-primary-soft)', borderColor: 'var(--brand-primary-border)' }}>
          <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{selectedIds.size} selected</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button size="sm" variant="outline" onClick={() => setSelectedIds(new Set())}>Clear</Button>
            <Button size="sm" variant="danger" leftIcon={<Trash2 size={14} />} onClick={() => setConfirmBulkDelete(true)}>
              Delete Selected
            </Button>
          </div>
        </Card>
      )}

      <Card padding="0" style={{ overflow: 'hidden' }}>
        <DataTable
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          selectable
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          emptyState={
            <EmptyState
              icon={<FileSpreadsheet size={22} />}
              title="No matching transactions"
              description="Adjust your filters or add your first transaction."
              action={<Button size="sm" onClick={() => { setEditing(null); setModalOpen(true); }}>Add Transaction</Button>}
            />
          }
          mobileCardRender={(r, selected, onToggle) => (
            <div className="sw-card" style={{ padding: '0.85rem', borderColor: selected ? 'var(--brand-primary)' : undefined }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                  {onToggle && <input type="checkbox" checked={selected} onChange={onToggle} aria-label={`Select ${r.description}`} style={{ marginTop: 4 }} />}
                  <div>
                    <div style={{ fontWeight: 700 }}>{r.description}</div>
                    <div className="t-caption">{formatDisplayDate(r.date)} · {r.category}</div>
                  </div>
                </div>
                <span className={`t-money ${r.type === 'income' ? 'text-success' : 'text-warning'}`} style={{ fontWeight: 700 }}>
                  {r.type === 'income' ? '+' : '-'}{formatMoney(r.amount, r.currency)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem', marginTop: '0.5rem' }}>
                <Button size="sm" variant="ghost" onClick={() => void handleOpenView(r)}>Details</Button>
                <Button size="sm" variant="ghost" onClick={() => { setEditing(r); setModalOpen(true); }}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => setDeletingSingle(r)}>Delete</Button>
              </div>
            </div>
          )}
        />
      </Card>

      {/* Modals & Drawers */}
      <TransactionModal open={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} editingRecord={editing} />

      <Drawer open={Boolean(viewing)} onClose={() => setViewing(null)} title="Transaction Details">
        {viewing && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div className="sw-card" style={{ padding: '1rem' }}>
              <div className="t-caption">Amount</div>
              <div className={`t-display t-money ${viewing.type === 'income' ? 'text-success' : 'text-warning'}`} style={{ fontSize: '1.8rem', marginTop: '0.25rem' }}>
                {viewing.type === 'income' ? '+' : '-'}{formatMoney(viewing.amount, viewing.currency)}
              </div>
            </div>
            <dl style={{ display: 'grid', gap: '0.65rem', fontSize: '0.88rem' }}>
              <div><dt className="t-caption">Transaction ID</dt><dd className="t-money">{viewing.id}</dd></div>
              <div><dt className="t-caption">Description</dt><dd style={{ fontWeight: 600 }}>{viewing.description}</dd></div>
              <div><dt className="t-caption">Date</dt><dd>{formatDisplayDate(viewing.date)}</dd></div>
              <div><dt className="t-caption">Category / Source</dt><dd>{viewing.category}</dd></div>
              <div><dt className="t-caption">Payment Method</dt><dd>{viewing.paymentMethod || '—'}</dd></div>
              <div><dt className="t-caption">Merchant</dt><dd>{viewing.merchant || '—'}</dd></div>
              <div><dt className="t-caption">Notes</dt><dd>{viewing.notes || '—'}</dd></div>
              <div><dt className="t-caption">Created</dt><dd className="t-caption">{new Date(viewing.createdAt).toLocaleString()}</dd></div>
            </dl>
            {receiptUrl && (
              <div>
                <div className="t-caption" style={{ marginBottom: '0.35rem' }}>Receipt Attachment</div>
                <a href={receiptUrl} target="_blank" rel="noreferrer" className="sw-btn sw-btn-outline sw-btn-sm">
                  Open Receipt ({viewing.receiptName || 'File'})
                </a>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deletingSingle)}
        onClose={() => setDeletingSingle(null)}
        onConfirm={() => {
          if (deletingSingle) deleteByIds(new Set([deletingSingle.id]));
          setDeletingSingle(null);
        }}
        title="Delete Transaction"
        message={deletingSingle ? `Delete "${deletingSingle.description}" (${formatMoney(deletingSingle.amount, deletingSingle.currency)})? This cannot be undone.` : ''}
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={confirmBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
        onConfirm={() => {
          deleteByIds(selectedIds);
          setConfirmBulkDelete(false);
        }}
        title="Delete Selected Transactions"
        message={`Permanently delete ${selectedIds.size} selected transaction(s)? This cannot be undone.`}
        confirmLabel="Delete All Selected"
      />

      <Dialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Transactions from CSV"
        description="Expected columns: Date (YYYY-MM-DD), Description, Amount, Type (expense/income), Category, Currency (optional)."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
            <Button onClick={confirmCsvImport} disabled={importRows.filter((r) => !r.error && (!skipDuplicates || !r.isDuplicate)).length === 0}>
              Import Valid Rows
            </Button>
          </>
        }
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Choose CSV file"
            onChange={(e) => void handleCsvFileChange(e.target.files?.[0])}
          />
          {importRows.length > 0 && (
            <>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem' }}>
                <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
                <span>Skip duplicate rows already in your ledger ({importRows.filter((r) => r.isDuplicate).length} detected)</span>
              </label>
              <div className="sw-table-wrap" style={{ maxHeight: 280 }}>
                <table className="sw-table">
                  <thead>
                    <tr><th>Line</th><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {importRows.slice(0, 50).map((r) => (
                      <tr key={r.lineNumber}>
                        <td className="t-money">{r.lineNumber}</td>
                        <td className="t-money">{r.date || '—'}</td>
                        <td>{r.description || '—'}</td>
                        <td>{r.category}</td>
                        <td className="t-money">{formatMoney(r.amount, r.currency)}</td>
                        <td>
                          {r.error ? (
                            <Badge variant="danger">{r.error}</Badge>
                          ) : r.isDuplicate ? (
                            <Badge variant="warning">Duplicate</Badge>
                          ) : (
                            <Badge variant="success">Ready</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Dialog>
    </div>
  );
}
