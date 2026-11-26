import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Select } from '../../components/ui/FormControls';
import { Dropdown } from '../../components/ui/DropdownPopover';
import { Dialog } from '../../components/ui/Overlays';

describe('Custom Dropdowns & Select System', () => {
  it('renders custom Select without native <select> and selects options cleanly', () => {
    const onChange = vi.fn();
    function Harness() {
      const [val, setVal] = useState('INR');
      return (
        <Select
          label="Currency"
          value={val}
          onChange={(e) => {
            setVal(e.target.value);
            onChange(e.target.value);
          }}
          options={[
            { value: 'INR', label: 'INR (₹)' },
            { value: 'USD', label: 'USD ($)' },
            { value: 'EUR', label: 'EUR (€)' }
          ]}
        />
      );
    }

    const { container } = render(<Harness />);
    expect(container.querySelector('select')).toBeNull();

    const trigger = screen.getByRole('combobox', { name: /Currency/i });
    expect(trigger).toHaveTextContent('INR (₹)');

    fireEvent.click(trigger);
    const listbox = screen.getByRole('listbox');
    expect(listbox).toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: 'USD ($)' }));
    expect(onChange).toHaveBeenCalledWith('USD');
    expect(trigger).toHaveTextContent('USD ($)');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('supports keyboard navigation (ArrowDown, Enter, Escape) and keeps parent Dialog open on Escape', () => {
    const onDialogClose = vi.fn();
    function ModalHarness() {
      const [cat, setCat] = useState('Food');
      return (
        <Dialog open onClose={onDialogClose} title="Transaction">
          <Select
            label="Category"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            options={[
              { value: 'Food', label: 'Food' },
              { value: 'Bills', label: 'Bills' },
              { value: 'Travel', label: 'Travel' }
            ]}
          />
        </Dialog>
      );
    }

    render(<ModalHarness />);
    const trigger = screen.getByRole('combobox', { name: /Category/i });

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onDialogClose).not.toHaveBeenCalled();

    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(trigger).toHaveTextContent('Bills');
  });

  it('shows built-in option search filter for long option lists', () => {
    const options = Array.from({ length: 10 }, (_, idx) => ({
      value: `opt-${idx}`,
      label: idx === 7 ? 'United States (USD)' : `Region Option ${idx}`
    }));

    const onValueChange = vi.fn();
    render(<Select label="Country" value="opt-0" options={options} onValueChange={onValueChange} />);

    fireEvent.click(screen.getByRole('combobox', { name: /Country/i }));
    const filterInput = screen.getByPlaceholderText(/Filter options/i);
    fireEvent.change(filterInput, { target: { value: 'United' } });

    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.click(screen.getByRole('option', { name: 'United States (USD)' }));
    expect(onValueChange).toHaveBeenCalledWith('opt-7');
  });

  it('supports keyboard navigation and item selection on custom Dropdown menu', () => {
    const onProfile = vi.fn();
    const onLogout = vi.fn();
    render(
      <Dropdown
        trigger={<button type="button">Account</button>}
        items={[
          { id: 'prof', label: 'Profile', onSelect: onProfile },
          { id: 'out', label: 'Sign out', danger: true, onSelect: onLogout }
        ]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Account' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(onProfile).not.toHaveBeenCalled();
  });
});
