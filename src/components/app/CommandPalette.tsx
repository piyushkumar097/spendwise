import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, CreditCard, Plus, Search, Settings, Target } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatDisplayDate, formatMoney } from '../../lib/calculations';

interface CommandItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onOpenNewExpense,
  onOpenNewIncome
}: {
  open: boolean;
  onClose: () => void;
  onOpenNewExpense: () => void;
  onOpenNewIncome: () => void;
}) {
  const { workspace } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 10);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    const actions: CommandItem[] = [
      { id: 'act-exp', group: 'Quick Actions', title: 'Record Daily Expense', subtitle: 'Open expense entry dialog', icon: <Plus size={15} />, onSelect: () => { onClose(); onOpenNewExpense(); } },
      { id: 'act-inc', group: 'Quick Actions', title: 'Record Income', subtitle: 'Log salary, freelance, or allowance', icon: <Plus size={15} />, onSelect: () => { onClose(); onOpenNewIncome(); } },
      { id: 'nav-dash', group: 'Pages', title: 'Dashboard', subtitle: '/app/dashboard', icon: <Compass size={15} />, onSelect: () => { onClose(); navigate('/app/dashboard'); } },
      { id: 'nav-tx', group: 'Pages', title: 'All Transactions', subtitle: '/app/transactions', icon: <CreditCard size={15} />, onSelect: () => { onClose(); navigate('/app/transactions'); } },
      { id: 'nav-bud', group: 'Pages', title: 'Budgets & Caps', subtitle: '/app/budgets', icon: <Target size={15} />, onSelect: () => { onClose(); navigate('/app/budgets'); } },
      { id: 'nav-goals', group: 'Pages', title: 'Financial Goals', subtitle: '/app/goals', icon: <Target size={15} />, onSelect: () => { onClose(); navigate('/app/goals'); } },
      { id: 'nav-rec', group: 'Pages', title: 'Recurring Transactions', subtitle: '/app/recurring', icon: <Compass size={15} />, onSelect: () => { onClose(); navigate('/app/recurring'); } },
      { id: 'nav-rep', group: 'Pages', title: 'Reports & Print Export', subtitle: '/app/reports', icon: <Compass size={15} />, onSelect: () => { onClose(); navigate('/app/reports'); } },
      { id: 'nav-set', group: 'Pages', title: 'Settings & Preferences', subtitle: '/app/settings', icon: <Settings size={15} />, onSelect: () => { onClose(); navigate('/app/settings'); } }
    ];

    list.push(...actions);

    for (const goal of workspace.goals) {
      list.push({
        id: `goal-${goal.id}`,
        group: 'Goals',
        title: goal.title,
        subtitle: `${formatMoney(goal.currentAmount, goal.currency)} / ${formatMoney(goal.targetAmount, goal.currency)}`,
        icon: <Target size={15} />,
        onSelect: () => { onClose(); navigate('/app/goals'); }
      });
    }

    for (const cat of workspace.customCategories) {
      list.push({
        id: `cat-${cat}`,
        group: 'Categories',
        title: cat,
        subtitle: 'Custom category',
        icon: <Compass size={15} />,
        onSelect: () => { onClose(); navigate('/app/categories'); }
      });
    }

    for (const tx of [...workspace.expenses, ...workspace.income].slice(0, 60)) {
      list.push({
        id: `tx-${tx.id}`,
        group: 'Transactions',
        title: tx.description,
        subtitle: `${formatDisplayDate(tx.date)} · ${tx.category} · ${formatMoney(tx.amount, tx.currency)}`,
        icon: <CreditCard size={15} />,
        onSelect: () => { onClose(); navigate('/app/transactions'); }
      });
    }

    if (!q) return list.slice(0, 14);
    return list
      .filter((item) => item.title.toLowerCase().includes(q) || (item.subtitle && item.subtitle.toLowerCase().includes(q)))
      .slice(0, 16);
  }, [query, workspace, navigate, onClose, onOpenNewExpense, onOpenNewIncome]);

  if (!open) return null;

  return (
    <div
      className="sw-backdrop"
      style={{ alignItems: 'flex-start', paddingTop: 'min(12vh, 90px)', zIndex: 'var(--z-command)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global search and command palette"
        style={{
          width: 'min(100%, 600px)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0.85rem 1rem', borderBottom: '1px solid var(--border-subtle)' }}>
          <Search size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transactions, categories, goals, or jump to a page…"
            aria-label="Search workspace"
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: '0.95rem',
              color: 'var(--text-primary)'
            }}
          />
          <kbd className="sw-badge" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>ESC</kbd>
        </div>

        <div style={{ maxHeight: 380, overflowY: 'auto', padding: '0.5rem' }}>
          {items.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center' }} className="t-secondary">
              No matching transactions, goals, or commands found.
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onSelect}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  padding: '0.65rem 0.75rem',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  background: 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-subtle)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                  <span style={{ color: 'var(--brand-primary)', flexShrink: 0 }}>{item.icon}</span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {item.title}
                    </span>
                    {item.subtitle && (
                      <span className="t-caption" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.subtitle}
                      </span>
                    )}
                  </span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                  <span className="sw-badge">{item.group}</span>
                  <ArrowRight size={13} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
