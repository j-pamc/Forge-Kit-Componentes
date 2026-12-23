/**
 * Spec tests — FilterBar variants (spec/components/FilterBar.md, sections 4 and 6).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { FilterBar, type FilterField, type FilterState } from '../src/FilterBar';

afterEach(cleanup);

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

describe('FilterBar — panel variant', () => {
  it('renders one labelled control per field', async () => {
    render(<FilterBar variant="panel" fields={FIELDS} />);

    expect(await screen.findByLabelText('Name')).toBeTruthy();
    expect(screen.getByLabelText('Status')).toBeTruthy();
    expect(screen.getByLabelText('Age')).toBeTruthy();
    expect(screen.getByLabelText('Due')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Active' })).toBeTruthy();
    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeTruthy();
  });

  it('commits only on Apply', async () => {
    const onChange = vi.fn();
    render(<FilterBar variant="panel" fields={FIELDS} onChange={onChange} />);

    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'cafe' } });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onChange).toHaveBeenCalledWith(filter({
      filters: [{ field: 'name', operator: 'contains', value: 'cafe' }]
    }));
  });

  it('commits every change with applyOnChange', async () => {
    const onChange = vi.fn();
    render(<FilterBar variant="panel" applyOnChange fields={FIELDS} onChange={onChange} />);

    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'tea' } });
    expect(onChange).toHaveBeenCalledWith(filter({
      filters: [{ field: 'name', operator: 'contains', value: 'tea' }]
    }));
  });

  it('clears search and filters on Reset', async () => {
    const onChange = vi.fn();
    render(
      <FilterBar
        variant="panel"
        fields={FIELDS}
        defaultValue={filter({
          search: 'cafe',
          filters: [{ field: 'name', operator: 'contains', value: 'cafe' }]
        })}
        onChange={onChange}
      />
    );

    expect((await screen.findByRole('searchbox', { name: 'Search' }) as HTMLInputElement).value).toBe('cafe');
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    expect(onChange).toHaveBeenCalledWith(filter());
    expect((screen.getByRole('searchbox', { name: 'Search' }) as HTMLInputElement).value).toBe('');
  });

  it('collapses and expands the panel with an accessible toggle', async () => {
    render(
      <FilterBar
        variant="panel"
        fields={FIELDS}
        defaultValue={filter({ filters: [{ field: 'name', operator: 'contains', value: 'cafe' }] })}
      />
    );

    const toggle = await screen.findByRole('button', { name: 'Filters (1)' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByLabelText('Name')).toBeNull();

    fireEvent.click(toggle);
    expect(screen.getByLabelText('Name')).toBeTruthy();
  });

  it('starts collapsed with defaultCollapsed', async () => {
    render(<FilterBar variant="panel" defaultCollapsed fields={FIELDS} />);
    const toggle = await screen.findByRole('button', { name: 'Filters (0)' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByLabelText('Name')).toBeNull();
  });

  it('announces the result count in a live region', async () => {
    render(<FilterBar variant="panel" fields={FIELDS} count={12} />);
    const count = await screen.findByText('12 results');
    expect(count.getAttribute('aria-live')).toBe('polite');
  });
});

describe('FilterBar — chips presets and field search', () => {
  it('applies a saved filter from the presets menu', () => {
    const onChange = vi.fn();
    const mine = filter({ filters: [{ field: 'status', operator: 'is', value: 'done' }] });
    render(<FilterBar fields={FIELDS} presets={[{ name: 'Mine', state: mine }]} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Saved filters' }));
    const menu = screen.getByRole('menu', { name: 'Saved filters' });
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Mine' }));

    expect(onChange).toHaveBeenCalledWith(mine);
    expect(screen.getByText('Status: Done')).toBeTruthy();
  });

  it('searches the field menu and shows the active count', () => {
    render(
      <FilterBar
        fields={FIELDS}
        defaultValue={filter({ filters: [{ field: 'status', operator: 'is', value: 'done' }] })}
      />
    );

    expect(document.querySelector('.fkc-filter-bar__badge')?.textContent).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Filter 1' }));
    const search = screen.getByRole('searchbox', { name: 'Search fields' });
    fireEvent.change(search, { target: { value: 'age' } });

    const menu = screen.getByRole('menu', { name: 'Fields' });
    expect(within(menu).queryByRole('menuitem', { name: 'Name' })).toBeNull();
    expect(within(menu).getByRole('menuitem', { name: 'Age' })).toBeTruthy();
  });

  it('labels a non-is chip with its operator', () => {
    render(
      <FilterBar
        fields={FIELDS}
        defaultValue={filter({ filters: [{ field: 'name', operator: 'contains', value: 'cafe' }] })}
      />
    );
    expect(screen.getByText('Name: cafe')).toBeTruthy();
    expect(screen.getByText('contains')).toBeTruthy();
  });
});
