import React, { useId } from 'react';
import { Eye, EyeOff, Search, X } from 'lucide-react';
import { CURRENCIES } from '../../lib/constants';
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
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, options, children, containerClassName = '', id, required, className = '', ...rest }, ref) => {
    const autoId = useId();
    const selectId = id || autoId;
    const errorId = `${selectId}-err`;
    const hintId = `${selectId}-hint`;
    const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`sw-field ${containerClassName}`}>
        {label && (
          <label htmlFor={selectId} className="sw-label" data-required={required ? 'true' : undefined}>
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`sw-select ${className}`}
          {...rest}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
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
