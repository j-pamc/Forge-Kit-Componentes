import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { Badge, DataTable, type DataTableColumn } from '../src';

interface Person {
  id: string;
  name: string;
  age: number;
  status: 'active' | 'invited';
}

const PEOPLE: Person[] = [
  { id: 'zoe', name: 'Zoe', age: 31, status: 'active' },
  { id: 'ada', name: 'Ada', age: 36, status: 'invited' },
  { id: 'alan', name: 'Alan', age: 41, status: 'active' }
];

const columns: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortable: true, sortValue: (row) => row.name },
  { id: 'age', header: 'Age', cell: (row) => row.age, sortable: true, sortValue: (row) => row.age, align: 'end' },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => (
      <Badge size="sm" variant={row.status === 'active' ? 'success' : 'neutral'}>
        {row.status}
      </Badge>
    )
  }
];

class ResizeObserverMock {
  static width = 390;
  callback: (entries: Array<{ contentRect: { width: number } }>) => void;
  constructor(callback: (entries: Array<{ contentRect: { width: number } }>) => void) {
    this.callback = callback;
  }
  observe() {
    this.callback([{ contentRect: { width: ResizeObserverMock.width } }]);
  }
  disconnect() {}
}

describe('DataTable toolbar', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders one toolbar row with the actions and no permanent selection row', () => {
    const { container } = render(
      <DataTable data={PEOPLE} columns={columns} getRowId={(row) => row.id} columnMenu selection="multiple" />
    );
    expect(container.querySelectorAll('.fkc-filter-bar__bar')).toHaveLength(1);
    expect(container.querySelector('.fkc-data-table__selection')).toBeNull();
    expect(container.querySelector('.fkc-filter-bar__summary')).toBeNull();
    expect(screen.getByRole('button', { name: 'Filter' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sort by' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Columns' })).toBeTruthy();
  });

  it('shows the active row with one chip per filter and per sort, and removing a chip clears it', () => {
    const { container } = render(
      <DataTable
        data={PEOPLE}
        columns={columns}
        getRowId={(row) => row.id}
        defaultQuery={{ sort: { columnId: 'age', direction: 'desc' }, filters: { status: 'active' } }}
      />
    );
    expect(container.querySelectorAll('.fkc-filter-bar__chips .fkc-filter-bar__chip')).toHaveLength(2);
    expect(container.querySelector('.fkc-filter-bar__summary')).not.toBeNull();

    const sortChip = container.querySelector('.fkc-filter-bar__chips .fkc-filter-bar__chip:last-of-type') as HTMLElement;
    expect(sortChip.textContent).toContain('Age');
    fireEvent.click(sortChip.querySelector('.fkc-filter-bar__chip-remove')!);
    expect(screen.getByRole('columnheader', { name: 'Age' }).getAttribute('aria-sort')).toBe('none');
    expect(container.querySelectorAll('.fkc-filter-bar__chips .fkc-filter-bar__chip')).toHaveLength(1);

    fireEvent.click(container.querySelector('.fkc-filter-bar__chip-remove')!);
    expect(container.querySelector('.fkc-filter-bar__chips .fkc-filter-bar__chip')).toBeNull();
    expect(container.querySelector('.fkc-filter-bar__summary')).toBeNull();
  });

  it('shows the selection bar only while rows are selected', () => {
    const { container } = render(
      <DataTable data={PEOPLE} columns={columns} getRowId={(row) => row.id} selection="multiple" />
    );
    expect(container.querySelector('.fkc-data-table__selection')).toBeNull();
    fireEvent.click(screen.getAllByRole('checkbox', { name: /Select row/ })[0]!);
    expect(container.querySelector('.fkc-data-table__selection')?.textContent).toContain('1 selected');
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(container.querySelector('.fkc-data-table__selection')).toBeNull();
  });

  it('uses cards only below 640 px of container width', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    ResizeObserverMock.width = 600;
    const { unmount } = render(<DataTable data={PEOPLE} columns={columns} getRowId={(row) => row.id} />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    unmount();

    ResizeObserverMock.width = 700;
    render(<DataTable data={PEOPLE} columns={columns} getRowId={(row) => row.id} />);
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it('renders the card status as a badge, not a combobox', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    ResizeObserverMock.width = 390;
    render(<DataTable data={PEOPLE} columns={columns} getRowId={(row) => row.id} />);
    const cards = screen.getAllByRole('listitem');
    expect(within(cards[0]!).queryByRole('combobox')).toBeNull();
    expect(cards[0]!.querySelector('.fkc-badge')?.textContent).toBe('active');
  });
});
