import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Pagination } from './DataDisplay';

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  hideOnMobile?: boolean;
}

export interface DataTableProps<T> {
  rows: T[];
  columns: DataColumn<T>[];
  getRowId: (row: T) => string;
  emptyState?: React.ReactNode;
  pageSize?: number;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  onToggleSelectAll?: (visibleIds: string[], checked: boolean) => void;
  mobileCardRender?: (row: T, isSelected: boolean, onToggle?: () => void) => React.ReactNode;
}

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  emptyState,
  pageSize = 15,
  selectable = false,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  mobileCardRender
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = React.useState<string | null>(null);
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState(1);

  const sortedRows = React.useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return rows;
    const getter = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [rows, columns, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  React.useEffect(() => {
    setPage(1);
  }, [rows.length, sortKey, sortDir]);

  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  const visibleIds = visibleRows.map(getRowId);
  const allVisibleSelected =
    selectable && visibleIds.length > 0 && visibleIds.every((id) => selectedIds?.has(id));

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div>
      {/* Mobile Card List (when mobileCardRender provided) */}
      {mobileCardRender && (
        <div className="sw-mobile-cards" style={{ display: 'none', flexDirection: 'column', gap: '0.65rem', padding: '0.85rem' }}>
          {visibleRows.map((row) => {
            const id = getRowId(row);
            const selected = Boolean(selectedIds?.has(id));
            return (
              <React.Fragment key={id}>
                {mobileCardRender(row, selected, onToggleSelect ? () => onToggleSelect(id) : undefined)}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Desktop / Responsive Table */}
      <div className={`sw-table-wrap ${mobileCardRender ? 'sw-desktop-table-wrap' : ''}`}>
        <table className="sw-table">
          <thead>
            <tr>
              {selectable && (
                <th style={{ width: 42 }}>
                  <input
                    type="checkbox"
                    aria-label="Select all visible rows"
                    checked={allVisibleSelected}
                    onChange={(e) => onToggleSelectAll?.(visibleIds, e.target.checked)}
                    style={{ width: 17, height: 17, accentColor: 'var(--brand-primary)', cursor: 'pointer' }}
                  />
                </th>
              )}
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const ariaSort = col.sortValue
                  ? isSorted
                    ? sortDir === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                  : undefined;

                return (
                  <th
                    key={col.key}
                    aria-sort={ariaSort}
                    style={{ textAlign: col.align || 'left' }}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          border: 'none',
                          background: 'transparent',
                          color: 'inherit',
                          font: 'inherit',
                          textTransform: 'inherit',
                          letterSpacing: 'inherit',
                          cursor: 'pointer'
                        }}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" />
                        ) : (
                          <ArrowUpDown size={13} style={{ opacity: 0.45 }} aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => {
              const id = getRowId(row);
              const selected = Boolean(selectedIds?.has(id));
              return (
                <tr key={id} style={selected ? { background: 'var(--brand-primary-soft)' } : undefined}>
                  {selectable && (
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Select row ${id}`}
                        checked={selected}
                        onChange={() => onToggleSelect?.(id)}
                        style={{ width: 17, height: 17, accentColor: 'var(--brand-primary)', cursor: 'pointer' }}
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: col.align || 'left' }}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={sortedRows.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <style>{`
        @media (max-width: 720px) {
          .sw-mobile-cards { display: flex !important; }
          .sw-desktop-table-wrap { display: none !important; }
        }
      `}</style>
    </div>
  );
}
