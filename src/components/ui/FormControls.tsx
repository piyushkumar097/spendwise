import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Eye, EyeOff, Search, X } from 'lucide-react';
import { CURRENCIES } from '../../lib/constants';
import { computeFloatingPosition, type FloatingPosition } from '../../lib/floatingPosition';
import type { CurrencyCode } from '../../types/finance';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, leftAdornment, rightAdornment, containerClassName = '', id, required, className = '', ...rest }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;
    const errorId = `${inputId}-err`;
    const hintId = `${inputId}-hint`;
    const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`sw-field ${containerClassName}`}>
        {label && (
          <label htmlFor={inputId} className="sw-label" data-required={required ? 'true' : undefined}>
            {label}
          </label>
        )}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          {leftAdornment && (
            <span style={{ position: 'absolute', left: '0.8rem', display: 'inline-flex', alignItems: 'center', color: 'var(--text-muted)', pointerEvents: 'none' }}>
              {leftAdornment}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`sw-input ${className}`}
            style={{
              paddingLeft: leftAdornment ? '2.4rem' : undefined,
              paddingRight: rightAdornment ? '2.8rem' : undefined
            }}
            {...rest}
          />
          {rightAdornment && (
            <span style={{ position: 'absolute', right: '0.5rem', display: 'inline-flex', alignItems: 'center' }}>
              {rightAdornment}
            </span>
          )}
        </div>
        {hint && !error && (
          <span id={hintId} className="sw-hint">
            {hint}
          </span>
        )}
        {error && (
          <span id={errorId} className="sw-error-text" role="alert">
            {error}
          </span>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

export function PasswordInput(props: Omit<InputProps, 'type' | 'rightAdornment'>) {
  const [visible, setVisible] = React.useState(false);
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      rightAdornment={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          style={{
            border: 'none',
            background: 'transparent',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            width: 36,
            height: 36,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 'var(--radius-sm)'
          }}
        >
          {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
      }
    />
  );
}

export interface CurrencyInputProps extends Omit<InputProps, 'type' | 'leftAdornment'> {
  currency?: CurrencyCode;
}

export function CurrencyInput({ currency = 'INR', className = '', ...rest }: CurrencyInputProps) {
  const sym = CURRENCIES[currency]?.symbol || '₹';
  return (
    <Input
      type="number"
      inputMode="decimal"
      step="any"
      min="0.01"
      className={`t-money ${className}`}
      leftAdornment={<span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{sym}</span>}
      {...rest}
    />
  );
}

export function DatePicker(props: Omit<InputProps, 'type'>) {
  return <Input type="date" {...props} />;
}

export interface SearchInputProps extends Omit<InputProps, 'type' | 'leftAdornment' | 'rightAdornment'> {
  onClear?: () => void;
}

export function SearchInput({ value, onClear, placeholder = 'Search…', ...rest }: SearchInputProps) {
  return (
    <Input
      type="search"
      value={value}
      placeholder={placeholder}
      leftAdornment={<Search size={16} aria-hidden="true" />}
      rightAdornment={
        value && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              width: 32,
              height: 32,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={15} aria-hidden="true" />
          </button>
        ) : undefined
      }
      {...rest}
    />
  );
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface SelectChangeEvent {
  target: { value: string; name: string };
  currentTarget: { value: string; name: string };
}

export interface SelectProps {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
  children?: React.ReactNode;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  onChange?: (e: SelectChangeEvent) => void;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  size?: 'sm' | 'md';
  align?: 'left' | 'right';
  minMenuWidth?: number;
  searchable?: boolean;
  className?: string;
  containerClassName?: string;
  style?: React.CSSProperties;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

function resolveSelectOptions(options?: SelectOption[], children?: React.ReactNode): SelectOption[] {
  if (options) return options;
  const resolved: SelectOption[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement(child) && child.type === 'option') {
      const p = child.props as { value?: string | number; disabled?: boolean; children?: React.ReactNode };
      const text =
        typeof p.children === 'string' || typeof p.children === 'number'
          ? String(p.children)
          : String(p.value ?? '');
      resolved.push({
        value: String(p.value ?? text),
        label: text,
        disabled: Boolean(p.disabled)
      });
    }
  });
  return resolved;
}

export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      label,
      hint,
      error,
      options,
      children,
      value,
      defaultValue,
      placeholder = 'Select an option…',
      onChange,
      onValueChange,
      disabled = false,
      required = false,
      name = '',
      id,
      size = 'md',
      align = 'left',
      minMenuWidth,
      searchable,
      className = '',
      containerClassName = '',
      style,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy
    },
    ref
  ) => {
    const autoId = useId();
    const selectId = id || autoId;
    const listboxId = `${selectId}-listbox`;
    const errorId = `${selectId}-err`;
    const hintId = `${selectId}-hint`;
    const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

    const resolvedOptions = useMemo(() => resolveSelectOptions(options, children), [options, children]);
    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = useState<string>(() =>
      defaultValue !== undefined ? defaultValue : resolvedOptions[0]?.value ?? ''
    );
    const currentValue = isControlled ? value : uncontrolledValue;
    const selectedOption = resolvedOptions.find((opt) => opt.value === currentValue);

    const [open, setOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
    const [position, setPosition] = useState<FloatingPosition | null>(null);

    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const typeaheadRef = useRef<{ buffer: string; timer: number | null }>({ buffer: '', timer: null });

    const setMergedTriggerRef = useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    const showSearch = searchable ?? resolvedOptions.length > 8;
    const filteredOptions = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return resolvedOptions;
      return resolvedOptions.filter((opt) => opt.label.toLowerCase().includes(q));
    }, [resolvedOptions, searchQuery]);

    const updatePosition = useCallback(() => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      setPosition(
        computeFloatingPosition({
          triggerRect: rect,
          estimatedHeight: Math.min(resolvedOptions.length * 40 + (showSearch ? 52 : 12), 290),
          minWidth: minMenuWidth ?? (size === 'sm' ? 168 : 196),
          matchTriggerWidth: true,
          align
        })
      );
    }, [align, minMenuWidth, resolvedOptions.length, showSearch, size]);

    const closeMenu = useCallback((returnFocus = false) => {
      setOpen(false);
      setSearchQuery('');
      setHighlightedIndex(-1);
      if (returnFocus) {
        window.requestAnimationFrame(() => triggerRef.current?.focus());
      }
    }, []);

    const selectOption = useCallback(
      (opt: SelectOption) => {
        if (opt.disabled) return;
        if (!isControlled) setUncontrolledValue(opt.value);
        const eventPayload: SelectChangeEvent = {
          target: { value: opt.value, name },
          currentTarget: { value: opt.value, name }
        };
        onChange?.(eventPayload);
        onValueChange?.(opt.value);
        closeMenu(true);
      },
      [closeMenu, isControlled, name, onChange, onValueChange]
    );

    const findNextEnabledIndex = useCallback(
      (startIndex: number, direction: 1 | -1) => {
        if (filteredOptions.length === 0) return -1;
        let idx = startIndex;
        for (let step = 0; step < filteredOptions.length; step++) {
          idx = (idx + direction + filteredOptions.length) % filteredOptions.length;
          if (!filteredOptions[idx].disabled) return idx;
        }
        return -1;
      },
      [filteredOptions]
    );

    const openMenu = useCallback(() => {
      if (disabled) return;
      updatePosition();
      const selectedIdx = resolvedOptions.findIndex((o) => o.value === currentValue && !o.disabled);
      const firstEnabledIdx = resolvedOptions.findIndex((o) => !o.disabled);
      setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : firstEnabledIdx);
      setSearchQuery('');
      setOpen(true);
    }, [currentValue, disabled, resolvedOptions, updatePosition]);

    useLayoutEffect(() => {
      if (!open) return;
      updatePosition();
      if (showSearch && typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
      }
    }, [open, showSearch, updatePosition]);

    useEffect(() => {
      if (!open) return;
      const onPointerDown = (e: MouseEvent) => {
        const target = e.target as Node | null;
        if (
          target &&
          !triggerRef.current?.contains(target) &&
          !menuRef.current?.contains(target)
        ) {
          closeMenu(false);
        }
      };
      const onCaptureKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closeMenu(true);
        } else if (e.key === 'Tab') {
          if (menuRef.current?.contains(document.activeElement)) {
            e.preventDefault();
            closeMenu(true);
          } else {
            closeMenu(false);
          }
        }
      };
      const onViewportChange = () => updatePosition();

      document.addEventListener('mousedown', onPointerDown);
      window.addEventListener('keydown', onCaptureKeyDown, true);
      window.addEventListener('resize', onViewportChange);
      window.addEventListener('scroll', onViewportChange, true);
      return () => {
        document.removeEventListener('mousedown', onPointerDown);
        window.removeEventListener('keydown', onCaptureKeyDown, true);
        window.removeEventListener('resize', onViewportChange);
        window.removeEventListener('scroll', onViewportChange, true);
      };
    }, [closeMenu, open, updatePosition]);

    useEffect(() => {
      if (!open || highlightedIndex < 0) return;
      const node = optionRefs.current[highlightedIndex];
      node?.scrollIntoView?.({ block: 'nearest' });
    }, [highlightedIndex, open]);

    const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) {
          openMenu();
        } else {
          setHighlightedIndex((prev) =>
            findNextEnabledIndex(prev < 0 ? (e.key === 'ArrowDown' ? -1 : 0) : prev, e.key === 'ArrowDown' ? 1 : -1)
          );
        }
        return;
      }
      if (open && e.key === 'Home') {
        e.preventDefault();
        setHighlightedIndex(filteredOptions.findIndex((o) => !o.disabled));
        return;
      }
      if (open && e.key === 'End') {
        e.preventDefault();
        for (let i = filteredOptions.length - 1; i >= 0; i--) {
          if (!filteredOptions[i].disabled) {
            setHighlightedIndex(i);
            break;
          }
        }
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && open) {
        e.preventDefault();
        if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
          selectOption(filteredOptions[highlightedIndex]);
        }
        return;
      }
      if (!showSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const buf = typeaheadRef.current.buffer + e.key.toLowerCase();
        typeaheadRef.current.buffer = buf;
        if (typeaheadRef.current.timer) window.clearTimeout(typeaheadRef.current.timer);
        typeaheadRef.current.timer = window.setTimeout(() => {
          typeaheadRef.current.buffer = '';
        }, 500);
        const matchIdx = resolvedOptions.findIndex(
          (o) => !o.disabled && o.label.toLowerCase().startsWith(buf)
        );
        if (matchIdx >= 0) {
          if (open) {
            setHighlightedIndex(matchIdx);
          } else {
            selectOption(resolvedOptions[matchIdx]);
          }
        }
      }
    };

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => findNextEnabledIndex(prev, 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => findNextEnabledIndex(prev < 0 ? 0 : prev, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
          selectOption(filteredOptions[highlightedIndex]);
        } else if (filteredOptions.length === 1 && !filteredOptions[0].disabled) {
          selectOption(filteredOptions[0]);
        }
      }
    };

    const compactFieldStyle: React.CSSProperties | undefined =
      style?.width === 'auto' ? { width: 'auto' } : undefined;

    const menuNode =
      open && position && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-labelledby={label ? `${selectId}-label` : ariaLabelledBy}
              aria-label={!label ? ariaLabel : undefined}
              data-sw-floating-portal="true"
              className="sw-select-menu"
              style={{
                top: position.top,
                bottom: position.bottom,
                left: position.left,
                width: position.width,
                maxHeight: position.maxHeight
              }}
            >
              {showSearch && (
                <div className="sw-select-search-wrap">
                  <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0, marginLeft: '0.25rem' }} aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setHighlightedIndex(0);
                    }}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Filter options…"
                    aria-label="Filter dropdown options"
                    className="sw-select-search-input"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear filter"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        padding: '0.2rem'
                      }}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              <div className="sw-select-list">
                {filteredOptions.length === 0 ? (
                  <div className="sw-select-empty">No matching options</div>
                ) : (
                  filteredOptions.map((opt, idx) => {
                    const isSelected = opt.value === currentValue;
                    const isHighlighted = idx === highlightedIndex;
                    return (
                      <button
                        key={opt.value}
                        ref={(el) => {
                          optionRefs.current[idx] = el;
                        }}
                        id={`${listboxId}-opt-${idx}`}
                        type="button"
                        role="option"
                        tabIndex={-1}
                        aria-selected={isSelected}
                        aria-disabled={opt.disabled || undefined}
                        data-selected={isSelected ? 'true' : undefined}
                        data-highlighted={isHighlighted ? 'true' : undefined}
                        data-disabled={opt.disabled ? 'true' : undefined}
                        className="sw-select-option"
                        onMouseEnter={() => {
                          if (!opt.disabled) setHighlightedIndex(idx);
                        }}
                        onClick={() => selectOption(opt)}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
                          {opt.icon}
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {opt.label}
                          </span>
                        </span>
                        {isSelected && <Check size={15} style={{ flexShrink: 0 }} aria-hidden="true" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>,
            document.body
          )
        : null;

    return (
      <div className={`sw-field ${containerClassName}`} style={compactFieldStyle}>
        {label && (
          <label
            id={`${selectId}-label`}
            htmlFor={selectId}
            className="sw-label"
            data-required={required ? 'true' : undefined}
          >
            {label}
          </label>
        )}
        <div style={{ position: 'relative' }}>
          <button
            ref={setMergedTriggerRef}
            id={selectId}
            type="button"
            role="combobox"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listboxId : undefined}
            aria-activedescendant={open && highlightedIndex >= 0 ? `${listboxId}-opt-${highlightedIndex}` : undefined}
            aria-invalid={error ? true : undefined}
            aria-required={required || undefined}
            aria-describedby={describedBy}
            aria-labelledby={!ariaLabel && label ? `${selectId}-label` : ariaLabelledBy}
            aria-label={ariaLabel}
            className={`sw-select-trigger ${size === 'sm' ? 'sw-select-trigger-sm' : ''} ${className}`}
            style={style}
            onClick={() => (open ? closeMenu(false) : openMenu())}
            onKeyDown={handleTriggerKeyDown}
          >
            <span className={`sw-select-value ${!selectedOption ? 'sw-select-placeholder' : ''}`}>
              {selectedOption?.icon}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selectedOption ? selectedOption.label : placeholder}
              </span>
            </span>
            <ChevronDown size={size === 'sm' ? 14 : 16} className="sw-select-chevron" aria-hidden="true" />
          </button>
          {required && (
            <input
              tabIndex={-1}
              aria-hidden="true"
              required
              value={currentValue}
              onChange={() => {}}
              style={{
                position: 'absolute',
                opacity: 0,
                width: 1,
                height: 1,
                bottom: 0,
                left: 0,
                pointerEvents: 'none'
              }}
            />
          )}
        </div>
        {menuNode}
        {hint && !error && (
          <span id={hintId} className="sw-hint">
            {hint}
          </span>
        )}
        {error && (
          <span id={errorId} className="sw-error-text" role="alert">
            {error}
          </span>
        )}
      </div>
    );
  }
);
Select.displayName = 'Select';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, containerClassName = '', id, required, className = '', ...rest }, ref) => {
    const autoId = useId();
    const areaId = id || autoId;
    const errorId = `${areaId}-err`;
    const hintId = `${areaId}-hint`;
    const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`sw-field ${containerClassName}`}>
        {label && (
          <label htmlFor={areaId} className="sw-label" data-required={required ? 'true' : undefined}>
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={areaId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`sw-textarea ${className}`}
          {...rest}
        />
        {hint && !error && <span id={hintId} className="sw-hint">{hint}</span>}
        {error && <span id={errorId} className="sw-error-text" role="alert">{error}</span>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
