/**
 * Spec tests — MultiSelect (spec/components/MultiSelect.md; contract: src/MultiSelect/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { ForgeKCProvider, MultiSelect } from '../src';

afterEach(cleanup);

const OPTIONS = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'alan', label: 'Alan Turing' },
  { value: 'grace', label: 'Grace Hopper' }
];

const fieldOf = (name = 'Assignees') => screen.getByRole('combobox', { name }) as HTMLInputElement;
const listOf = () => screen.getByRole('listbox');
const optionNames = () =>
  within(listOf())
    .getAllByRole('option')
    .map((option) => option.textContent);

describe('MultiSelect — chips, combobox and listbox semantics', () => {
  it('shows selected values as chips before the combobox and exposes the multiselect listbox', () => {
    render(<MultiSelect label="Assignees" options={OPTIONS} defaultValue={['ada']} />);
    const field = fieldOf();
    const wrap = field.closest('.fkc-multi-select__wrap') as HTMLElement;

    expect(wrap.firstElementChild?.className).toContain('fkc-chip');
    expect(screen.getByText('Ada Lovelace').className).toContain('fkc-chip__label');
    expect(screen.getByRole('button', { name: 'Remove Ada Lovelace' })).toBeTruthy();
    expect(field.getAttribute('aria-expanded')).toBe('false');

    fireEvent.focus(field);
    const list = listOf();

    expect(field.getAttribute('aria-expanded')).toBe('true');
    expect(field.getAttribute('aria-controls')).toBe(list.id);
    expect(list.getAttribute('aria-multiselectable')).toBe('true');

    const ada = screen.getByRole('option', { name: 'Ada Lovelace' });
    const alan = screen.getByRole('option', { name: 'Alan Turing' });
    expect(ada.getAttribute('aria-selected')).toBe('true');
    expect(alan.getAttribute('aria-selected')).toBe('false');

    const active = field.getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    expect(document.getElementById(active as string)?.textContent).toBe('Ada Lovelace');
  });
});

describe('MultiSelect — filtering and keyboard', () => {
  it('filters, moves, toggles with Enter or click, closes with Escape and removes the last chip on Backspace', () => {
    const onChange = vi.fn();
    render(
      <MultiSelect
        label="Assignees"
        options={OPTIONS}
        defaultValue={['grace']}
        onChange={onChange}
      />
    );
    const field = fieldOf();
    fireEvent.focus(field);

    fireEvent.change(field, { target: { value: 'al' } });
    expect(optionNames()).toEqual(['Alan Turing']);

    fireEvent.change(field, { target: { value: '' } });
    expect(optionNames()).toEqual(['Ada Lovelace', 'Alan Turing', 'Grace Hopper']);

    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(
      document.getElementById(field.getAttribute('aria-activedescendant') as string)?.textContent
    ).toBe('Alan Turing');

    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(
      document.getElementById(field.getAttribute('aria-activedescendant') as string)?.textContent
    ).toBe('Ada Lovelace');

    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['grace', 'ada']);
    expect(screen.queryByRole('listbox')).toBeTruthy();

    fireEvent.click(screen.getByRole('option', { name: 'Alan Turing' }));
    expect(onChange).toHaveBeenLastCalledWith(['grace', 'ada', 'alan']);
    expect(screen.queryByRole('listbox')).toBeTruthy();

    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(field.getAttribute('aria-expanded')).toBe('false');

    fireEvent.focus(field);
    expect(field.value).toBe('');
    fireEvent.keyDown(field, { key: 'Backspace' });
    expect(onChange).toHaveBeenLastCalledWith(['grace', 'ada']);
  });
});

describe('MultiSelect — limits and select all', () => {
  it('disables the remaining options when maxSelections is reached', () => {
    render(
      <MultiSelect label="Assignees" options={OPTIONS} maxSelections={1} defaultValue={['ada']} />
    );
    fireEvent.focus(fieldOf());

    expect(screen.getByRole('option', { name: 'Alan Turing' }).getAttribute('aria-disabled')).toBe(
      'true'
    );
    expect(screen.getByRole('option', { name: 'Grace Hopper' }).getAttribute('aria-disabled')).toBe(
      'true'
    );
    expect(
      screen.getByRole('option', { name: 'Ada Lovelace' }).hasAttribute('aria-disabled')
    ).toBe(false);

    fireEvent.click(screen.getByRole('option', { name: 'Alan Turing' }));
    expect(screen.queryByRole('button', { name: 'Remove Alan Turing' })).toBeNull();
  });

  it('adds a first select-all row that reflects mixed, selects and clears all enabled options', () => {
    const onChange = vi.fn();
    render(<MultiSelect label="Assignees" options={OPTIONS} selectAll onChange={onChange} />);
    fireEvent.focus(fieldOf());

    expect(listOf().firstElementChild?.textContent).toBe('Select all');
    const all = screen.getByRole('option', { name: 'Select all' });
    expect(all.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(screen.getByRole('option', { name: 'Ada Lovelace' }));
    expect(all.getAttribute('aria-checked')).toBe('mixed');
    expect(all.hasAttribute('data-fkc-mixed')).toBe(true);

    fireEvent.click(all);
    expect(onChange).toHaveBeenLastCalledWith(['ada', 'alan', 'grace']);
    expect(all.getAttribute('aria-checked')).toBe('true');

    fireEvent.click(all);
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(all.getAttribute('aria-checked')).toBe('false');
  });
});

describe('MultiSelect — portal and virtualization', () => {
  it('portals the list to the body and windows more than 100 options', () => {
    const options = Array.from({ length: 101 }, (_, index) => ({
      value: `value-${index}`,
      label: `Option ${index + 1}`
    }));

    render(<MultiSelect label="Assignees" options={options} />);
    fireEvent.focus(fieldOf());

    const list = listOf();
    expect(list.closest('.fkc-multi-select')).toBeNull();
    expect(document.body.contains(list)).toBe(true);
    expect(list.hasAttribute('data-fkc-virtual')).toBe(true);
    expect(within(list).getAllByRole('option').length).toBeLessThan(101);
  });
});

describe('MultiSelect — forms and live region', () => {
  it('renders one hidden input per value and announces selections politely', () => {
    const { container } = render(
      <MultiSelect
        label="Assignees"
        name="assignees"
        options={OPTIONS}
        defaultValue={['ada']}
        onChange={() => {}}
      />
    );
    const hidden = () =>
      Array.from(container.querySelectorAll<HTMLInputElement>('input[type="hidden"]'));

    expect(hidden().map((input) => input.name)).toEqual(['assignees']);
    expect(hidden().map((input) => input.value)).toEqual(['ada']);

    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('aria-atomic')).toBe('true');

    fireEvent.focus(fieldOf());
    fireEvent.click(screen.getByRole('option', { name: 'Alan Turing' }));
    expect(hidden().map((input) => input.value)).toEqual(['ada', 'alan']);
    expect(screen.getByRole('status').textContent).toBe('Alan Turing selected');

    fireEvent.click(screen.getByRole('button', { name: 'Remove Ada Lovelace' }));
    expect(hidden().map((input) => input.value)).toEqual(['alan']);
    expect(screen.getByRole('status').textContent).toBe('Ada Lovelace removed');
  });

  it('wires the label, hint, error, required, size and disabled state', () => {
    const { rerender } = render(
      <MultiSelect label="Assignees" options={OPTIONS} hint="Pick people" error="Required" required />
    );
    const field = fieldOf();

    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-required')).toBe('true');
    const ids = (field.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids).toHaveLength(2);
    expect(document.getElementById(ids[0] as string)?.textContent).toBe('Pick people');
    expect(document.getElementById(ids[1] as string)?.textContent).toBe('Required');
    expect(
      (field.closest('.fkc-multi-select') as HTMLElement).getAttribute('data-fkc-size')
    ).toBe('md');

    rerender(
      <MultiSelect
        label="Assignees"
        options={OPTIONS}
        size="lg"
        disabled
        value={['ada']}
        onChange={() => {}}
      />
    );
    const disabledField = fieldOf();
    const root = disabledField.closest('.fkc-multi-select') as HTMLElement;
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    expect(root.hasAttribute('data-fkc-disabled')).toBe(true);
    expect((screen.getByRole('combobox') as HTMLInputElement).disabled).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Remove Ada Lovelace' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});

describe('MultiSelect — customization contract', () => {
  it('applies props from components.defaults.MultiSelect and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { MultiSelect: { size: 'lg' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <MultiSelect label="Assignees" options={OPTIONS} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-multi-select')!.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <MultiSelect label="Assignees" options={OPTIONS} size="sm" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-multi-select')!.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.<part> on the part', () => {
    render(
      <MultiSelect label="Assignees" options={OPTIONS} classNames={{ label: 'my-label' }} />
    );
    const label = screen.getByText('Assignees');
    expect(label.className).toContain('my-label');
    expect(label.className).toContain('fkc-multi-select__label');
  });

  it('unstyled removes the base class but keeps the consumer class and data-* attributes', () => {
    render(
      <MultiSelect
        label="Assignees"
        options={OPTIONS}
        unstyled
        className="app-multi-select"
        data-testid="multi-select-root"
      />
    );
    const root = screen.getByTestId('multi-select-root') as HTMLElement;
    expect(root.className).toBe('app-multi-select');
    expect(root.className).not.toContain('fkc-multi-select');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts style on the root', () => {
    render(
      <MultiSelect
        label="Assignees"
        options={OPTIONS}
        data-testid="multi-select-root"
        style={{ marginTop: 4 }}
      />
    );
    const root = screen.getByTestId('multi-select-root') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
  });
});
