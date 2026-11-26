import type { CurrencyCode, TransactionRecord, TransactionType } from '../types/finance';
import { CURRENCIES } from './constants';
import { getTodayString, roundMoney } from './calculations';

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  // Guard against spreadsheet formula injection (=, +, -, @) while keeping plain text safe
  const guarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function buildTransactionsCsv(
  expenses: TransactionRecord[],
  income: TransactionRecord[],
  defaultCurrency: CurrencyCode = 'INR'
): string {
  const combined = [
    ...expenses.map((e) => ({ ...e, type: 'expense' as const })),
    ...income.map((i) => ({ ...i, type: 'income' as const }))
  ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const headers = [
    'Transaction ID',
    'Type',
    'Date',
    'Description',
    'Amount',
    'Currency',
    'Category / Source',
    'Merchant',
    'Payment Method',
    'Notes'
  ];

  const rows = combined.map((tx) => [
    sanitizeCsvCell(tx.id),
    sanitizeCsvCell(tx.type === 'expense' ? 'Expense' : 'Income'),
    sanitizeCsvCell(tx.date),
    sanitizeCsvCell(tx.description),
    String(tx.amount),
    sanitizeCsvCell(tx.currency || defaultCurrency),
    sanitizeCsvCell(tx.category),
    sanitizeCsvCell(tx.merchant || ''),
    sanitizeCsvCell(tx.paymentMethod || ''),
    sanitizeCsvCell(tx.notes || '')
  ]);

  return '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface ParsedCsvImportRow {
  lineNumber: number;
  type: TransactionType;
  date: string;
  description: string;
  amount: number;
  currency: CurrencyCode;
  category: string;
  merchant?: string;
  paymentMethod?: string;
  notes?: string;
  isDuplicate: boolean;
  error?: string;
}

function parseCsvLines(source: string): string[][] {
  const cleaned = source.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export function parseTransactionsCsv(
  csvText: string,
  existingRecords: TransactionRecord[],
  defaultCurrency: CurrencyCode = 'INR'
): ParsedCsvImportRow[] {
  const rows = parseCsvLines(csvText);
  if (rows.length < 2) return [];

  const header = rows[0].map((h) => h.toLowerCase());
  const findCol = (...candidates: string[]) =>
    header.findIndex((h) => candidates.some((c) => h.includes(c)));

  const typeIdx = findCol('type');
  const dateIdx = findCol('date');
  const descIdx = findCol('description', 'title', 'memo');
  const amountIdx = findCol('amount', 'value');
  const curIdx = findCol('currency');
  const catIdx = findCol('category', 'source');
  const merchIdx = findCol('merchant', 'payee');
  const methodIdx = findCol('method', 'payment');
  const notesIdx = findCol('note');

  const existingFingerprints = new Set(
    existingRecords.map(
      (tx) => `${tx.type}|${tx.date}|${roundMoney(tx.amount, tx.currency)}|${(tx.description || '').trim().toLowerCase()}`
    )
  );

  const seenInFile = new Set<string>();
  const results: ParsedCsvImportRow[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    const rawType = (typeIdx >= 0 ? cols[typeIdx] : 'expense').toLowerCase();
    const type: TransactionType = rawType.includes('inc') ? 'income' : 'expense';
    const rawDate = dateIdx >= 0 ? cols[dateIdx] : getTodayString();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '';
    const description = (descIdx >= 0 ? cols[descIdx] : '').replace(/^'/, '').trim();
    const rawAmount = amountIdx >= 0 ? cols[amountIdx].replace(/[^0-9.-]/g, '') : '';
    const parsedAmount = Number(rawAmount);
    const rawCurrency = (curIdx >= 0 ? cols[curIdx] : defaultCurrency).toUpperCase() as CurrencyCode;
    const currency: CurrencyCode = CURRENCIES[rawCurrency] ? rawCurrency : defaultCurrency;
    const category = (catIdx >= 0 ? cols[catIdx] : 'Other').replace(/^'/, '').trim() || 'Other';
    const merchant = merchIdx >= 0 ? cols[merchIdx].replace(/^'/, '').trim() : undefined;
    const paymentMethod = methodIdx >= 0 ? cols[methodIdx].replace(/^'/, '').trim() : undefined;
    const notes = notesIdx >= 0 ? cols[notesIdx].replace(/^'/, '').trim() : undefined;

    let error: string | undefined;
    if (!date) error = 'Invalid date (expected YYYY-MM-DD)';
    else if (!description) error = 'Description is required';
    else if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) error = 'Amount must be greater than 0';

    const amount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? roundMoney(parsedAmount, currency) : 0;
    const fp = `${type}|${date}|${amount}|${description.toLowerCase()}`;
    const isDuplicate = !error && (existingFingerprints.has(fp) || seenInFile.has(fp));
    if (!error) seenInFile.add(fp);

    results.push({
      lineNumber: i + 1,
      type,
      date,
      description,
      amount,
      currency,
      category,
      merchant,
      paymentMethod,
      notes,
      isDuplicate,
      error
    });
  }

  return results;
}
