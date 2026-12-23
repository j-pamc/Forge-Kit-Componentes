/**
 * Spec tests — FilterBar (spec/components/FilterBar.md; contract: src/FilterBar/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import {
  FilterBar,
  useFilteredData,
  type FilterField,
  type FilterState
} from '../src/FilterBar';
import { ForgeKCProvider } from '../src';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const FIELDS: FilterField[] = [
  { id: 'name', label: 'Name', type: 'text' },
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'done', label: 'Done' },
      { value: 'todo', label: 'To do' }
    ]
  },
  { id: 'age', label: 'Age', type: 'number' },
  { id: 'due', label: 'Due', type: 'date' },
  { id: 'active', label: 'Active', type: 'boolean' }
];

const filter = (value: Partial<FilterState> = {}): FilterState => ({
  search: '',
  filters: [],
  ...value
});

describe('FilterBar — adding filters', () => {
  it('adds a chip from the field menu and reports the new state', () => {
    const onChange = vi.fn();
    render(<FilterBar fields={FIELDS} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(screen.getByRole('menu', { name: 'Fields' })).toBeTruthy();

    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Status' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0]).toEqual(filter({
      filters: [{ field: 'status', operator: 'is', value: 'done' }]
    }));
    expect(screen.getByText('Status: Done')).toBeTruthy();
  });

  it('only offers fields that are not already used', () => {
    render(
      <FilterBar
        fields={FIELDS}
        defaultValue={filter({ filters: [{ field: 'status', operator: 'is', value: 'done' }] })}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Filter 1' }));
    const menu = screen.getByRole('menu');
    expect(within(menu).queryByRole('menuitem', { name: 'Status' })).toBeNull();
    expect(within(menu).getByRole('menuitem', { name: 'Name' })).toBeTruthy();
  });
});

describe('FilterBar — editing and removing chips', () => {
  it('edits the operator and the value through the chip Popover', () => {
    const onChange = vi.fn();
    render(
      <FilterBar
        fields={FIELDS}
        defaultValue={filter({ filters: [{ field: 'status', operator: 'is', value: 'done' }] })}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Edit Status: Done' }));

    const operator = screen.getByRole('combobox', { name: 'Operator' });
    fireEvent.click(operator);
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'is not' }));

    expect(onChange.mock.calls.at(-1)![0].filters[0]).toEqual({
      field: 'status',
      operator: 'is-not',
      value: 'done'
    });

    const value = screen.getByRole('combobox', { name: 'Value' });
    fireEvent.click(value);
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'To do' }));

    expect(onChange.mock.calls.at(-1)![0].filters[0]).toEqual({
      field: 'status',
      operator: 'is-not',
      value: 'todo'
    });
    expect(screen.getByText('Status: To do')).toBeTruthy();
    expect(document.querySelector('.fkc-filter-bar__chip-label + span')?.textContent).toBe('is not');
  });

  it('removes a chip with the × control and reports the remaining filters', () => {
    const onChange = vi.fn();
    render(
      <FilterBar
        fields={FIELDS}
        defaultValue={filter({
          filters: [
            { field: 'status', operator: 'is', value: 'done' },
            { field: 'name', operator: 'contains', value: 'cafe' }
          ]
        })}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove Status: Done' }));

    expect(onChange).toHaveBeenCalledWith(filter({
      filters: [{ field: 'name', operator: 'contains', value: 'cafe' }]
    }));
    expect(screen.queryByText('Status: Done')).toBeNull();
  });

  it('shows Clear all only when something is active and clears search and filters', () => {
    const onChange = vi.fn();
    render(
      <FilterBar
        fields={FIELDS}
        defaultValue={filter({ search: 'cafe', filters: [{ field: 'status', operator: 'is', value: 'done' }] })}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));

    expect(onChange).toHaveBeenCalledWith(filter());
    expect((screen.getByRole('searchbox', { name: 'Search' }) as HTMLInputElement).value).toBe('');
    expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
  });
});

describe('FilterBar — search', () => {
  it('debounces the search by 200 ms', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<FilterBar fields={FIELDS} onChange={onChange} />);

    const search = screen.getByRole('searchbox', { name: 'Search' });
    fireEvent.change(search, { target: { value: 'cafe' } });

    expect(onChange).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(199);
    });
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onChange).toHaveBeenCalledWith(filter({ search: 'cafe' }));
  });

  it('takes only the last value when the user keeps typing', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<FilterBar fields={FIELDS} onChange={onChange} />);

    const search = screen.getByRole('searchbox', { name: 'Search' });
    fireEvent.change(search, { target: { value: 'ca' } });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.change(search, { target: { value: 'cafe' } });
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(filter({ search: 'cafe' }));
  });
});

describe('FilterBar — quick filters and result count', () => {
  it('toggles a quick filter on and off', () => {
    const onChange = vi.fn();
    const mine = filter({ filters: [{ field: 'name', operator: 'contains', value: 'cafe' }] });
    render(
      <FilterBar
        fields={FIELDS}
        quickFilters={[{ label: 'My tasks', state: mine }]}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'My tasks' }));
    expect(onChange).toHaveBeenCalledWith(mine);
    expect(screen.getByRole('button', { name: 'My tasks' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'My tasks' }));
    expect(onChange).toHaveBeenLastCalledWith(filter());
    expect(screen.getByRole('button', { name: 'My tasks' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('renders the result count slot', () => {
    render(<FilterBar fields={FIELDS} count={24} />);
    expect(screen.getByText('24 results')).toBeTruthy();
  });
});

describe('FilterBar — controlled state', () => {
  it('never edits a controlled value but reports each requested state', () => {
    const onChange = vi.fn();
    render(
      <FilterBar
        fields={FIELDS}
        value={filter({ filters: [{ field: 'status', operator: 'is', value: 'done' }] })}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove Status: Done' }));
    expect(onChange).toHaveBeenCalledWith(filter());
    expect(screen.getByText('Status: Done')).toBeTruthy();
  });
});

describe('useFilteredData', () => {
  it('memoises applyFilters for the current rows, fields and state', () => {
    const rows = [
      { id: 1, status: 'done' },
      { id: 2, status: 'todo' }
    ];
    const fields: FilterField[] = [
      {
        id: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'done', label: 'Done' },
          { value: 'todo', label: 'To do' }
        ]
      }
    ];
    let result: Array<{ id: number; status: string }> = [];

    function Example() {
      result = useFilteredData(rows, fields, filter({
        filters: [{ field: 'status', operator: 'is', value: 'done' }]
      }));
      return null;
    }

    render(<Example />);
    expect(result.map((row) => row.id)).toEqual([1]);
  });
});

describe('FilterBar — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { FilterBar: { variant: 'panel' } } } }}>
        <FilterBar fields={FIELDS} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-filter-bar')!.getAttribute('data-fkc-variant')).toBe('panel');
  });

  it('classNames.chips lands on the chips, style lands on the root, colour feeds its tokens', () => {
    const { container } = render(
      <FilterBar
        fields={FIELDS}
        classNames={{ chips: 'my-chips' }}
        style={{ marginTop: 4 }}
        color="#111"
        background="#eee"
      />
    );
    const root = container.querySelector('.fkc-filter-bar') as HTMLElement;
    expect(root.querySelector('.my-chips')).toBeTruthy();
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-filter-bar-fg')).toBe('#111');
    expect(root.style.getPropertyValue('--fkc-filter-bar-bg')).toBe('#eee');
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    render(<FilterBar fields={FIELDS} unstyled className="app-bar" />);
    const root = document.querySelector('.app-bar') as HTMLElement;
    expect(root.className.split(' ')).not.toContain('fkc-filter-bar');
    expect(root.getAttribute('data-fkc-variant')).toBe('chips');
    expect(root.getAttribute('role')).toBe('group');
  });
});
