import { describe, it, expect, afterEach, vi, type Mock } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { DataTable, type DataTableColumn } from '../src';
import type { DataTableQuery } from '../src/DataTable';

interface Person {
  id: string;
  name: string;
  age: number;
  status: 'active' | 'invited';
}

const PEOPLE: Person[] = [
  { id: 'zoe', name: 'Zoe', age: 31, status: 'active' },
  { id: 'ada', name: 'Ada', age: 36, status: 'invited' },
  { id: 'alan', name: 'Alan', age: 31, status: 'active' },
  { id: 'bo', name: 'Bo', age: 20, status: 'active' }
];

const columns: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortable: true, sortValue: (row) => row.name },
  { id: 'status', header: 'Status', cell: (row) => row.status, sortable: true, sortValue: (row) => row.status },
  { id: 'age', header: 'Age', cell: (row) => row.age, sortable: true, sortValue: (row) => row.age, align: 'end' }
];

const asc = (columnId: string) => ({ columnId, direction: 'asc' as const });
const desc = (columnId: string) => ({ columnId, direction: 'desc' as const });

function queriesOf(spy: Mock): DataTableQuery[] {
  return spy.mock.calls.map(([query]) => query as DataTableQuery);
}

function lastSorts(spy: Mock) {
  return queriesOf(spy).at(-1)?.sorts;
}

function nameOrder(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent ?? '');
}

function header(name: string) {
  return screen.getByRole('columnheader', { name });
}

function headerButton(name: string) {
  return screen.getByRole('button', { name });
}

afterEach(() => {
  window.localStorage.clear();
});

describe('DataTable multi-column sort', () => {
  it('keeps the single sort without multiSort', async () => {
    const onQueryChange = vi.fn();
    render(<DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} onQueryChange={onQueryChange} />);
    fireEvent.click(headerButton('Name'));
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('name')]));
    fireEvent.click(headerButton('Age'), { shiftKey: true });
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('age')]));
    expect(queriesOf(onQueryChange).at(-1)?.sort).toEqual(asc('age'));
    expect(header('Name').getAttribute('aria-sort')).toBe('none');
    expect(header('Age').getAttribute('aria-sort')).toBe('ascending');
  });

  it('adds, flips and removes a level with Shift+click', async () => {
    const onQueryChange = vi.fn();
    render(
      <DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} multiSort onQueryChange={onQueryChange} />
    );
    fireEvent.click(headerButton('Status'));
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('status'), asc('name')]));
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('status'), desc('name')]));
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('status')]));
    expect(queriesOf(onQueryChange).at(-1)?.sort).toEqual(asc('status'));
  });

  it('adds a level from Shift+Enter on a header', async () => {
    const onQueryChange = vi.fn();
    render(
      <DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} multiSort onQueryChange={onQueryChange} />
    );
    fireEvent.click(headerButton('Status'));
    fireEvent.keyDown(headerButton('Age'), { key: 'Enter', shiftKey: true });
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('status'), asc('age')]));
  });

  it('orders rows by every level in turn', async () => {
    render(<DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} multiSort />);
    fireEvent.click(headerButton('Status'));
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() => expect(nameOrder()).toEqual(['Alan', 'Bo', 'Zoe', 'Ada']));
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() => expect(nameOrder()).toEqual(['Zoe', 'Bo', 'Alan', 'Ada']));
  });

  it('shows the level numbers and aria-sort on the primary column only', async () => {
    render(<DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} multiSort />);
    fireEvent.click(headerButton('Status'));
    expect(header('Status').querySelector('.fkc-data-table__sort-level')).toBeNull();
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() => expect(header('Name').querySelector('.fkc-data-table__sort-level')?.textContent).toBe('2'));
    expect(header('Status').querySelector('.fkc-data-table__sort-level')?.textContent).toBe('1');
    expect(header('Status').getAttribute('aria-sort')).toBe('ascending');
    expect(header('Name').getAttribute('aria-sort')).toBe('none');
  });

  it('shows one numbered chip per level and removes a level from its chip', async () => {
    const onQueryChange = vi.fn();
    const { container } = render(
      <DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} multiSort onQueryChange={onQueryChange} />
    );
    fireEvent.click(headerButton('Status'));
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    const first = await screen.findByText('1 Status');
    expect(screen.getByText('2 Name')).toBeTruthy();
    const chips = Array.from(container.querySelectorAll('.fkc-filter-bar__chip')).map((chip) => chip.textContent);
    expect(chips).toEqual(['1 Status', '2 Name']);
    fireEvent.click(first.closest('.fkc-filter-bar__chip')!.querySelector('button')!);
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('name')]));
    expect(screen.queryByText('1 Status')).toBeNull();
  });

  it('edits the levels in the Sort by popover', async () => {
    const onQueryChange = vi.fn();
    render(
      <DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} multiSort onQueryChange={onQueryChange} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Sort by' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add sort level' }));
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('name')]));
    fireEvent.click(screen.getByRole('button', { name: 'Add sort level' }));
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('name'), asc('status')]));
    fireEvent.click(screen.getAllByRole('button', { name: 'Move sort up' })[1]!);
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([asc('status'), asc('name')]));
    fireEvent.click(screen.getAllByRole('button', { name: 'Ascending' })[0]!);
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([desc('status'), asc('name')]));
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove sort' })[1]!);
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([desc('status')]));
    expect(queriesOf(onQueryChange).at(-1)?.sort).toEqual(desc('status'));
  });

  it('mirrors the primary sort from sorts and keeps the rest', async () => {
    const onQueryChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={PEOPLE}
        getRowId={(row) => row.id}
        multiSort
        defaultQuery={{ sort: desc('age') }}
        onQueryChange={onQueryChange}
      />
    );
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() => expect(lastSorts(onQueryChange)).toEqual([desc('age'), asc('name')]));
    expect(queriesOf(onQueryChange).at(-1)?.sort).toEqual(desc('age'));
  });

  it('loads a single sort saved before multi-column sort', () => {
    window.localStorage.setItem(
      'fkc:datatable:old-sort',
      JSON.stringify({ sort: desc('age'), pageSize: 10, filters: {}, globalFilter: '' })
    );
    render(<DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} multiSort persist="old-sort" />);
    expect(header('Age').getAttribute('aria-sort')).toBe('descending');
    expect(nameOrder()).toEqual(['Ada', 'Zoe', 'Alan', 'Bo']);
  });

  it('passes every level to the loader', async () => {
    const loader = vi.fn(async (_query: DataTableQuery) => ({ rows: PEOPLE, total: PEOPLE.length }));
    render(<DataTable columns={columns} data={loader} getRowId={(row) => row.id} multiSort />);
    await waitFor(() => expect(loader).toHaveBeenCalled());
    fireEvent.click(headerButton('Status'));
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() => {
      const query = loader.mock.calls.at(-1)?.[0] as DataTableQuery | undefined;
      expect(query?.sorts).toEqual([asc('status'), asc('name')]);
    });
  });

  it('announces the sort order', async () => {
    render(<DataTable columns={columns} data={PEOPLE} getRowId={(row) => row.id} multiSort />);
    fireEvent.click(headerButton('Status'));
    fireEvent.click(headerButton('Name'), { shiftKey: true });
    await waitFor(() =>
      expect(screen.getByText('Sorted by Status ascending, then Name ascending')).toBeTruthy()
    );
  });
});
