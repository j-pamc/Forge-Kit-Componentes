/**
 * Spec tests — DataTable base (spec/components/DataTable.md, T7.1)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within, waitFor, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ConfirmProvider, ForgeKCProvider, type DataTableColumn } from '../src';
import { DataTableEngine as DataTable } from '../src/DataTableEngine';

afterEach(cleanup);

type Person = { id: string; name: string; age: number; status: string };

const PEOPLE: Person[] = [
  { id: 'zoe', name: 'Zoe', age: 31, status: 'active' },
  { id: 'ada', name: 'Ada', age: 36, status: 'invited' },
  { id: 'alan', name: 'Alan', age: 41, status: 'active' }
];

const columns: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortable: true, sortValue: (row) => row.name },
  { id: 'age', header: 'Age', cell: (row) => row.age, sortable: true, sortValue: (row) => row.age, align: 'end' },
  { id: 'status', header: 'Status', cell: (row) => row.status }
];

const bodyRows = (container: HTMLElement) => container.querySelectorAll('tbody tr');
const firstCell = (container: HTMLElement) => bodyRows(container)[0]?.querySelector('td')?.textContent;

describe('DataTable — density', () => {
  it('cycles to compact with Mod+Shift+D', () => {
    const { container } = render(
      <ForgeKCProvider>
        <DataTable rows={PEOPLE} columns={columns} getRowId={(row: Person) => row.id} />
      </ForgeKCProvider>
    );
    const root = container.querySelector('.fkc-data-table') as HTMLElement;
    expect(root.getAttribute('data-fkc-density')).not.toBe('compact');

    fireEvent.keyDown(root, { key: 'd', ctrlKey: true, shiftKey: true });
    expect(root.getAttribute('data-fkc-density')).toBe('compact');

    fireEvent.keyDown(root, { key: 'd', ctrlKey: true, shiftKey: true });
    expect(root.getAttribute('data-fkc-density')).toBe('comfortable');
  });
});

describe('T7.1 — DataTable semantics', () => {
  it('renders a semantic table with caption, headers, row count and cells', () => {
    const { container } = render(
      <DataTable columns={columns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );

    const table = screen.getByRole('table', { name: 'People' });
    expect(table.getAttribute('aria-rowcount')).toBe('3');
    expect(table.getAttribute('aria-colcount')).toBe('3');
    expect(container.querySelector('caption')!.textContent).toBe('People');
    expect(within(table).getByRole('columnheader', { name: 'Name' })).toBeTruthy();
    expect(bodyRows(container)).toHaveLength(3);
    expect(firstCell(container)).toBe('Zoe');
    expect(screen.getByRole('region', { name: 'People' }).getAttribute('tabindex')).toBe('0');
  });

  it('keeps the original order when no sort is requested', () => {
    const { container } = render(
      <DataTable columns={columns} rows={PEOPLE} getRowId={(row) => row.id} />
    );
    expect(bodyRows(container)[0]!.querySelector('td')!.textContent).toBe('Zoe');
    expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('aria-sort')).toBe('none');
    expect(screen.getByRole('columnheader', { name: 'Status' }).hasAttribute('aria-sort')).toBe(false);
  });
});

describe('T7.1 — sorting', () => {
  it('cycles asc → desc → none on the same header and reports each change', () => {
    const onSortChange = vi.fn();
    const { container } = render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        onSortChange={onSortChange}
      />
    );
    const button = screen.getByRole('button', { name: 'Name' });
    const header = screen.getByRole('columnheader', { name: 'Name' });

    fireEvent.click(button);
    expect(onSortChange).toHaveBeenLastCalledWith({ columnId: 'name', direction: 'asc' });
    expect(header.getAttribute('aria-sort')).toBe('ascending');
    expect(firstCell(container)).toBe('Ada');

    fireEvent.click(button);
    expect(onSortChange).toHaveBeenLastCalledWith({ columnId: 'name', direction: 'desc' });
    expect(header.getAttribute('aria-sort')).toBe('descending');
    expect(firstCell(container)).toBe('Zoe');

    fireEvent.click(button);
    expect(onSortChange).toHaveBeenLastCalledWith(null);
    expect(header.getAttribute('aria-sort')).toBe('none');
    expect(firstCell(container)).toBe('Zoe');
  });

  it('sorts numbers and uses a custom comparator when provided', () => {
    const { container } = render(
      <DataTable columns={columns} rows={PEOPLE} getRowId={(row) => row.id} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Age' }));
    expect(firstCell(container)).toBe('Zoe'); // 31
    fireEvent.click(screen.getByRole('button', { name: 'Age' }));
    expect(firstCell(container)).toBe('Alan'); // 41

    const byLength: DataTableColumn<Person>[] = [
      {
        id: 'name',
        header: 'Name',
        cell: (row) => row.name,
        sortable: true,
        compare: (a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name)
      }
    ];
    const second = render(
      <DataTable columns={byLength} rows={PEOPLE} getRowId={(row) => row.id} />
    );
    fireEvent.click(within(second.container).getByRole('button', { name: 'Name' }));
    expect(second.container.querySelector('tbody td')!.textContent).toBe('Ada');
  });

  it('controlled sort follows the prop and still reports requests', () => {
    const onSortChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        sort={{ columnId: 'age', direction: 'desc' }}
        onSortChange={onSortChange}
      />
    );
    expect(screen.getByRole('columnheader', { name: 'Age' }).getAttribute('aria-sort')).toBe('descending');
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSortChange).toHaveBeenCalledWith({ columnId: 'name', direction: 'asc' });
    expect(screen.getByRole('columnheader', { name: 'Age' }).getAttribute('aria-sort')).toBe('descending');
  });
});

describe('T7.3 — filters', () => {
  const filterColumns: DataTableColumn<Person>[] = [
    { ...columns[0]!, filterable: true, filterType: 'text' as const },
    { ...columns[1]!, filterable: true, filterType: 'number' as const },
    {
      ...columns[2]!,
      filterable: true,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'invited', label: 'Invited' }
      ]
    }
  ];

  const addFilter = (name: string) => {
    fireEvent.click(screen.getByRole('button', { name: /^Filter/ }));
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Fields' })).getByRole('menuitem', { name })
    );
  };

  it('global search matches any column and updates the row count', async () => {
    const { container } = render(
      <DataTable columns={filterColumns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'ada' } });
    await waitFor(() => expect(bodyRows(container)).toHaveLength(1));
    expect(firstCell(container)).toBe('Ada');
    expect(screen.getByRole('table').getAttribute('aria-rowcount')).toBe('1');
    expect(screen.getByText('1 results')).toBeTruthy();
  });

  it('adds text and select filters as FilterBar chips and clears them', () => {
    const { container } = render(
      <DataTable columns={filterColumns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );

    addFilter('Name');
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: 'a' } });
    expect(bodyRows(container)).toHaveLength(2);

    addFilter('Status');
    expect(bodyRows(container)).toHaveLength(1);
    expect(screen.getByText('Name: a')).toBeTruthy();
    expect(screen.getByText('Status: Active')).toBeTruthy();
    expect(screen.getByText('1 results')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(bodyRows(container)).toHaveLength(3);
    expect(screen.getByText('3 results')).toBeTruthy();
  });

  it('applies a saved filter from the FilterBar quick filters and reports it in server queries', () => {
    const onQueryChange = vi.fn();
    render(
      <DataTable
        server
        total={3}
        columns={filterColumns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        onQueryChange={onQueryChange}
        savedFilters={[
          { id: 'active', name: 'Active only', filters: { status: 'active' } }
        ]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Active only' }));
    expect(onQueryChange).toHaveBeenCalledWith(
      expect.objectContaining({ filters: { status: 'active' }, globalFilter: '', page: 1 }),
      expect.any(AbortSignal)
    );
  });

  it('shows the FilterBar by default and hides it with filterBar={false}', () => {
    const { container, rerender } = render(
      <DataTable columns={filterColumns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );
    expect(screen.getByRole('group', { name: 'Fields' })).toBeTruthy();
    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Filters/ })).toBeNull();

    rerender(
      <DataTable
        filterBar={false}
        columns={filterColumns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        caption="People"
      />
    );
    expect(container.querySelector('.fkc-filter-bar')).toBeNull();
    expect(screen.queryByRole('searchbox', { name: 'Search' })).toBeNull();
  });

  it('restores the filter chips from the query filters', () => {
    const { container } = render(
      <DataTable
        columns={filterColumns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        defaultFilters={{ status: 'active' }}
        caption="People"
      />
    );
    expect(screen.getByText('Status: Active')).toBeTruthy();
    expect(bodyRows(container)).toHaveLength(2);
  });
});

describe('T7.2 — server mode', () => {
  it('does not sort or slice the current page and reports queries with abort signals', () => {
    const onQueryChange = vi.fn();
    const { container, unmount } = render(
      <DataTable
        server
        total={3}
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        pageSize={10}
        onQueryChange={onQueryChange}
      />
    );
    expect(firstCell(container)).toBe('Zoe');

    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(firstCell(container)).toBe('Zoe'); // the consumer owns the data
    const [firstQuery, firstSignal] = onQueryChange.mock.calls[0]!;
    expect(firstQuery).toEqual({
      page: 1,
      pageSize: 10,
      sort: { columnId: 'name', direction: 'asc' },
      sorts: [{ columnId: 'name', direction: 'asc' }],
      filters: {},
      globalFilter: ''
    });
    expect(firstSignal.aborted).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Age' }));
    const [, secondSignal] = onQueryChange.mock.calls[1]!;
    expect(firstSignal.aborted).toBe(true);
    expect(secondSignal.aborted).toBe(false);

    unmount();
    expect(secondSignal.aborted).toBe(true);
  });

  it('uses total for pagination even when the current page has fewer rows', () => {
    const onPageChange = vi.fn();
    const { container } = render(
      <DataTable
        server
        total={25}
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        pageSize={10}
        onPageChange={onPageChange}
      />
    );
    expect(bodyRows(container)).toHaveLength(3);
    expect(screen.getByRole('navigation', { name: 'Data table' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('marks a loading page busy and shows the loading row instead of the empty message', () => {
    const { container } = render(
      <DataTable
        server
        loading
        total={0}
        columns={columns}
        rows={[]}
        getRowId={(row) => (row as Person).id}
      />
    );
    expect(screen.getByText('Loading.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(container.querySelector('.fkc-data-table')!.getAttribute('data-fkc-loading')).toBe('');
  });
});

describe('T7.4 — selection and grid', () => {
  const rowCheckboxes = () => screen.getAllByRole('checkbox', { name: /Select row/ }) as HTMLInputElement[];
  const cellAt = (container: HTMLElement, row: number, column: number) =>
    container.querySelector<HTMLElement>(
      `td[data-fkc-cell][data-fkc-row-index="${row}"][data-fkc-col-index="${column}"]`
    )!;

  it('selects one row with radios in single mode and reports it', () => {
    const onSelectionChange = vi.fn();
    const { container } = render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        selection="single"
        onSelectionChange={onSelectionChange}
      />
    );
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios).toHaveLength(3);
    expect(container.querySelectorAll('.fkc-radio')).toHaveLength(3);
    expect(radios[0]!.classList.contains('fkc-radio__control')).toBe(true);
    fireEvent.click(radios[1]!);
    expect(onSelectionChange).toHaveBeenLastCalledWith(['ada']);
    expect(radios[0]!.checked).toBe(false);
    expect(radios[1]!.checked).toBe(true);
    expect(container.querySelectorAll('tbody tr[data-fkc-selected]')).toHaveLength(1);
    expect(screen.getByRole('table').getAttribute('aria-colcount')).toBe('4');
  });

  it('toggles rows, shows the indeterminate select all and clears the selection', () => {
    const onSelectionChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        selection="multiple"
        onSelectionChange={onSelectionChange}
      />
    );
    const selectAll = screen.getByLabelText('Select all rows') as HTMLInputElement;
    const boxes = rowCheckboxes();

    fireEvent.click(boxes[0]!);
    expect(onSelectionChange).toHaveBeenLastCalledWith(['zoe']);
    expect(selectAll.indeterminate).toBe(true);
    expect(screen.getByRole('status').textContent).toBe('1 selected');

    fireEvent.click(selectAll);
    expect(onSelectionChange).toHaveBeenLastCalledWith(['zoe', 'ada', 'alan']);
    expect(selectAll.checked).toBe(true);
    expect(selectAll.indeterminate).toBe(false);

    fireEvent.click(selectAll);
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
    expect(selectAll.checked).toBe(false);
  });

  it('extends a multiple selection with Shift+click and clears it with the toolbar button', () => {
    const onSelectionChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        selection="multiple"
        onSelectionChange={onSelectionChange}
      />
    );
    const boxes = rowCheckboxes();
    fireEvent.click(boxes[0]!);
    fireEvent.click(boxes[2]!, { shiftKey: true });
    expect(onSelectionChange).toHaveBeenLastCalledWith(['zoe', 'ada', 'alan']);

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByRole('button', { name: 'Clear selection' })).toBeNull();
  });

  it('follows a controlled selection without mutating it', () => {
    const onSelectionChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        selection="multiple"
        selectedRows={['ada']}
        onSelectionChange={onSelectionChange}
      />
    );
    const boxes = rowCheckboxes();
    expect(boxes[1]!.checked).toBe(true);
    fireEvent.click(boxes[0]!);
    expect(onSelectionChange).toHaveBeenLastCalledWith(['zoe', 'ada']);
    expect(boxes[0]!.checked).toBe(false);
    expect(boxes[1]!.checked).toBe(true);
  });

  it('renders the APG grid roles with one tabbable cell and moves focus with the keyboard', () => {
    const { container } = render(
      <div dir="rtl">
        <DataTable
          grid
          columns={columns}
          rows={PEOPLE}
          getRowId={(row) => row.id}
          caption="People"
          selection="multiple"
        />
      </div>
    );
    const grid = screen.getByRole('grid', { name: 'People' });
    expect(grid.getAttribute('aria-multiselectable')).toBe('true');
    expect(grid.getAttribute('aria-colcount')).toBe('4');
    expect(within(grid).getAllByRole('columnheader')).toHaveLength(4);
    expect(within(grid).getAllByRole('gridcell')).toHaveLength(12);

    const cells = Array.from(container.querySelectorAll<HTMLElement>('td[data-fkc-cell]'));
    expect(cells.filter((cell) => cell.tabIndex === 0)).toHaveLength(1);
    expect(cellAt(container, 0, 1).tabIndex).toBe(0);
    expect(
      rowCheckboxes().every((checkbox) => checkbox.tabIndex === -1)
    ).toBe(true);

    act(() => cellAt(container, 0, 1).focus());
    fireEvent.keyDown(cellAt(container, 0, 1), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cellAt(container, 1, 1));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(cellAt(container, 1, 3));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(document.activeElement).toBe(cellAt(container, 1, 0));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' }); // RTL: left moves forward
    expect(document.activeElement).toBe(cellAt(container, 1, 1));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' }); // RTL: right moves back
    expect(document.activeElement).toBe(cellAt(container, 1, 0));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' });
    expect(document.activeElement).toBe(cellAt(container, 2, 1));
    fireEvent.keyDown(document.activeElement!, { key: 'Home', ctrlKey: true });
    expect(document.activeElement).toBe(cellAt(container, 0, 0));
    fireEvent.keyDown(document.activeElement!, { key: 'End', ctrlKey: true });
    expect(document.activeElement).toBe(cellAt(container, 2, 3));
  });

  it('selects with Space, extends with Shift+Arrow, selects all with Ctrl+A and activates with Enter', () => {
    const onSelectionChange = vi.fn();
    const onOpen = vi.fn();
    const { container } = render(
      <DataTable
        grid
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        caption="People"
        selection="multiple"
        onSelectionChange={onSelectionChange}
        onOpen={onOpen}
      />
    );

    act(() => cellAt(container, 0, 1).focus());
    fireEvent.keyDown(document.activeElement!, { key: ' ' });
    expect(onSelectionChange).toHaveBeenLastCalledWith(['zoe']);
    expect(screen.getAllByRole('row')[1]!.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown', shiftKey: true });
    expect(onSelectionChange).toHaveBeenLastCalledWith(['zoe', 'ada']);
    expect(document.activeElement).toBe(cellAt(container, 1, 1));

    fireEvent.keyDown(document.activeElement!, { key: 'a', ctrlKey: true });
    expect(onSelectionChange).toHaveBeenLastCalledWith(['zoe', 'ada', 'alan']);

    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledWith(PEOPLE[1]);
  });
});

describe('T7.5 — inline editing', () => {
  const editColumns: DataTableColumn<Person>[] = [
    { ...columns[0]!, editable: true },
    columns[1]!,
    columns[2]!
  ];
  type EditProps = {
    onCellEdit?: (change: {
      row: Person;
      rowId: string;
      columnId: string;
      value: string;
    }) => void;
    onOpen?: (row: Person) => void;
    columns?: DataTableColumn<Person>[];
  };
  const editable = (props: EditProps = {}) =>
    render(
      <DataTable
        editing="cell"
        columns={editColumns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        caption="People"
        {...props}
      />
    );
  const cellAt = (container: HTMLElement, row: number, column: number) =>
    container.querySelector<HTMLElement>(
      `td[data-fkc-cell][data-fkc-row-index="${row}"][data-fkc-col-index="${column}"]`
    )!;

  it('starts editing with F2, announces it and cancels with Escape', () => {
    const onCellEdit = vi.fn();
    const { container } = editable({ onCellEdit });

    expect(screen.getByRole('grid', { name: 'People' })).toBeTruthy();
    act(() => cellAt(container, 0, 0).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'F2' });

    const input = screen.getByLabelText('Edit Name') as HTMLInputElement;
    expect(input.value).toBe('Zoe');
    expect(document.activeElement).toBe(input);
    expect(screen.getByRole('status').textContent).toBe('Editing Name');

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByLabelText('Edit Name')).toBeNull();
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(cellAt(container, 0, 0));
    expect(screen.getByRole('status').textContent).toBe('Edit canceled');
  });

  it('commits on Enter with the row and column and returns focus to the cell', () => {
    const onCellEdit = vi.fn();
    const onOpen = vi.fn();
    const { container } = editable({ onCellEdit, onOpen });

    fireEvent.doubleClick(cellAt(container, 0, 0));
    const input = screen.getByLabelText('Edit Name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Zoey' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onCellEdit).toHaveBeenCalledWith({
      row: PEOPLE[0],
      rowId: 'zoe',
      columnId: 'name',
      value: 'Zoey'
    });
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Edit Name')).toBeNull();
    expect(document.activeElement).toBe(cellAt(container, 0, 0));
    expect(screen.getByRole('status').textContent).toBe('Name updated');
  });

  it('keeps the editor open when validation fails and reports the message', () => {
    const onCellEdit = vi.fn();
    const validate = (value: string) => (value.trim() ? null : 'Name is required');
    editable({
      onCellEdit,
      columns: [{ ...editColumns[0]!, validate }, editColumns[1]!, editColumns[2]!]
    });

    fireEvent.doubleClick(screen.getAllByRole('gridcell')[0]!);
    const input = screen.getByLabelText('Edit Name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '  ' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onCellEdit).not.toHaveBeenCalled();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('Name is required');
    expect(screen.getByLabelText('Edit Name')).toBe(input);
  });

  it('commits on blur, while a non-editable cell keeps Enter as the row action', () => {
    const onCellEdit = vi.fn();
    const onOpen = vi.fn();
    const { container } = editable({ onCellEdit, onOpen });

    fireEvent.doubleClick(cellAt(container, 0, 0));
    const input = screen.getByLabelText('Edit Name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Ada' } });
    fireEvent.blur(input);
    expect(onCellEdit).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: 'zoe', columnId: 'name', value: 'Ada' })
    );

    act(() => cellAt(container, 0, 1).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'F2' });
    expect(screen.queryByLabelText('Edit Age')).toBeNull();
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledWith(PEOPLE[0]);
  });
});

describe('T7.6 — responsive layout', () => {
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

  const responsiveColumns: DataTableColumn<Person>[] = [
    { ...columns[0]!, priority: 1, editable: true },
    { ...columns[1]!, priority: 4 },
    { ...columns[2]!, priority: 2 }
  ];

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the card list below 40rem with priorities and selection', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    ResizeObserverMock.width = 390;
    const onSelectionChange = vi.fn();
    const onCellEdit = vi.fn();
    render(
      <DataTable
        columns={responsiveColumns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        caption="People"
        selection="multiple"
        editing="cell"
        onSelectionChange={onSelectionChange}
        onCellEdit={onCellEdit}
      />
    );

    expect(screen.queryByRole('grid')).toBeNull();
    const list = screen.getByRole('list', { name: 'People' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getByText('Zoe')).toBeTruthy();
    expect(within(list).getAllByText('active').length).toBeGreaterThan(0);
    expect(within(list).queryByText('31')).toBeNull(); // priority 4 is table-only

    fireEvent.click(screen.getAllByRole('checkbox', { name: /Select row/ })[0]!);
    expect(onSelectionChange).toHaveBeenLastCalledWith(['zoe']);

    fireEvent.click(within(list).getByRole('button', { name: 'Edit Name 1' }));
    const input = within(list).getByRole('textbox', { name: 'Edit Name' }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: 'Zoey' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCellEdit).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: 'zoe', columnId: 'name', value: 'Zoey' })
    );
    expect(document.activeElement?.textContent).toBe('Edit');
  });

  it('hides priority 4 and 5 columns in the medium table', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    ResizeObserverMock.width = 900;
    render(
      <DataTable columns={responsiveColumns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );

    const table = screen.getByRole('table');
    expect(within(table).queryByRole('columnheader', { name: 'Age' })).toBeNull();
    expect(within(table).getByRole('columnheader', { name: 'Status' })).toBeTruthy();
    expect(table.getAttribute('aria-colcount')).toBe('2');
  });
});

describe('T7.9 — expansion and actions', () => {
  const withDetail = (
    props: {
      onExpandedChange?: (ids: string[]) => void;
      expandedRows?: readonly string[];
    } = {}
  ) =>
    render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        caption="People"
        renderRowDetail={(row) => <p>Details for {row.name}</p>}
        {...props}
      />
    );

  it('expands one row into a named detail region and toggles it closed', () => {
    const onExpandedChange = vi.fn();
    withDetail({ onExpandedChange });

    const toggle = screen.getByRole('button', { name: 'Expand row 1' });
    expect(screen.getByRole('table').getAttribute('aria-rowcount')).toBe('3');
    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-controls')).toBe(
      screen.getByRole('region', { name: 'Row details' }).id
    );
    expect(screen.getByRole('region', { name: 'Row details' }).textContent).toContain(
      'Details for Zoe'
    );
    expect(screen.getByRole('table').getAttribute('aria-rowcount')).toBe('4');
    expect(onExpandedChange).toHaveBeenLastCalledWith(['zoe']);

    fireEvent.click(screen.getByRole('button', { name: 'Collapse row 1' }));
    expect(screen.queryByRole('region', { name: 'Row details' })).toBeNull();
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
  });

  it('follows a controlled expanded row', () => {
    withDetail({ expandedRows: ['ada'], onExpandedChange: vi.fn() });
    expect(screen.getAllByRole('region', { name: 'Row details' })).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Row details' }).textContent).toContain(
      'Details for Ada'
    );
  });

  it('runs a row action with the row and opens the menu from the trigger', () => {
    const onOpen = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        rowActions={[
          { id: 'open', label: 'Open', onSelect: onOpen },
          { id: 'delete', label: 'Delete', danger: true, onSelect: vi.fn() }
        ]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Row actions 1' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Open' }));
    expect(onOpen).toHaveBeenCalledWith(PEOPLE[0]);
  });

  it('asks for confirmation before a destructive row action', async () => {
    const onDelete = vi.fn();
    render(
      <ConfirmProvider>
        <DataTable
          columns={columns}
          rows={PEOPLE}
          getRowId={(row) => row.id}
          rowActions={[
            {
              id: 'delete',
              label: 'Delete',
              danger: true,
              confirm: { title: 'Delete row?' },
              onSelect: onDelete
            }
          ]}
        />
      </ConfirmProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Row actions 1' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(await screen.findByRole('alertdialog', { name: 'Delete row?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Row actions 1' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(await screen.findByRole('button', { name: 'OK' }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(PEOPLE[0]));
  });

  it('runs a bulk action with the selected ids', () => {
    const onArchive = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        selection="multiple"
        bulkActions={[{ id: 'archive', label: 'Archive selected', onSelect: onArchive }]}
      />
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Archive selected' }));
    expect(onArchive).toHaveBeenCalledWith(['zoe']);
  });
});

describe('T7.1 — pagination and states', () => {
  const many = Array.from({ length: 25 }, (_, index) => ({
    id: `p-${index + 1}`,
    name: `Person ${String(index + 1).padStart(2, '0')}`,
    age: 20 + index,
    status: 'active'
  }));

  it('slices the current page, clamps out-of-range pages and resets on page size change', () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    const { container } = render(
      <DataTable
        columns={columns}
        rows={many}
        getRowId={(row) => row.id}
        pageSize={10}
        pageSizeOptions={[10, 20]}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );
    expect(bodyRows(container)).toHaveLength(10);
    expect(firstCell(container)).toBe('Person 01');

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    expect(firstCell(container)).toBe('Person 11');

    fireEvent.click(screen.getByRole('combobox', { name: 'Rows per page' }));
    fireEvent.click(screen.getByRole('option', { name: '20' }));
    expect(onPageSizeChange).toHaveBeenLastCalledWith(20);
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    expect(firstCell(container)).toBe('Person 01');
  });

  it('clamps a controlled page beyond the last page', () => {
    const { container } = render(
      <DataTable columns={columns} rows={many.slice(0, 5)} getRowId={(row) => row.id} page={99} />
    );
    expect(bodyRows(container)).toHaveLength(5);
    expect(screen.queryByRole('navigation', { name: 'Data table' })).toBeNull();
  });

  it('renders the empty message with no table and no pagination', () => {
    render(
      <DataTable columns={columns} rows={[]} getRowId={(row) => (row as Person).id} emptyMessage="Nothing" />
    );
    expect(screen.getByText('Nothing')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Data table' })).toBeNull();
  });

  it('distinguishes no results from empty and clears the filters', async () => {
    const searchable: DataTableColumn<Person>[] = [
      { ...columns[0]!, filterable: true },
      columns[1]!,
      columns[2]!
    ];
    render(
      <DataTable
        columns={searchable}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        emptyMessage="No people"
      />
    );
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'zzz' } });
    await waitFor(() => expect(screen.getByText('No results')).toBeTruthy());
    expect(screen.queryByText('No people')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(screen.getByRole('table')).toBeTruthy());
  });

  it('shows an error state with a retry action', () => {
    const onRetry = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        error="The server did not answer"
        onRetry={onRetry}
      />
    );
    expect(screen.getByText('No data available')).toBeTruthy();
    expect(screen.getByText('The server did not answer')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('renders skeleton rows without exposing fake data', () => {
    const { container } = render(
      <DataTable
        server
        loading
        loadingMode="skeleton"
        total={0}
        pageSize={4}
        columns={columns}
        rows={[]}
        getRowId={(row) => (row as Person).id}
      />
    );
    expect(screen.queryByRole('table')).toBeNull();
    expect(container.querySelectorAll('.fkc-data-table__skeleton-bar')).toHaveLength(12);
    expect(screen.getByRole('status').textContent).toBe('Loading.');
  });

  it('skeletonRows sets the number of skeleton rows and is clamped from 1 to 20', () => {
    const view = (rows: number) =>
      render(
        <DataTable
          server
          loading
          loadingMode="skeleton"
          total={0}
          pageSize={4}
          skeletonRows={rows}
          columns={columns}
          rows={[]}
          getRowId={(row) => (row as Person).id}
        />
      );
    const first = view(8);
    expect(first.container.querySelectorAll('.fkc-data-table__skeleton-row')).toHaveLength(8);
    first.unmount();
    const second = view(99);
    expect(second.container.querySelectorAll('.fkc-data-table__skeleton-row')).toHaveLength(20);
    second.unmount();
    const third = view(0);
    expect(third.container.querySelectorAll('.fkc-data-table__skeleton-row')).toHaveLength(1);
  });

  it('keeps the rows and shows the indeterminate loading bar during a refresh', () => {
    const { container } = render(
      <DataTable
        server
        loading
        total={25}
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
      />
    );
    expect(screen.getByRole('table')).toBeTruthy();
    const bar = container.querySelector('.fkc-data-table__loading-bar');
    expect(bar).toBeTruthy();
    expect(bar!.getAttribute('data-fkc-state')).toBe('indeterminate');
    expect(bar!.querySelector('.fkc-progress__fill')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Loading.');
  });
});

describe('DataTable — view modes', () => {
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

  const root = (container: HTMLElement) => container.querySelector('.fkc-data-table')!;

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders view="list" as one list item per row and no table', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    ResizeObserverMock.width = 1200;
    const { container } = render(
      <DataTable view="list" columns={columns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );

    expect(screen.queryByRole('table')).toBeNull();
    const list = screen.getByRole('list', { name: 'People' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getByText('Zoe')).toBeTruthy();
    expect(root(container).getAttribute('data-fkc-view')).toBe('list');
  });

  it('renders the table for view="table" even when the container is narrow', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    ResizeObserverMock.width = 390;
    const { container } = render(
      <DataTable view="table" columns={columns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );

    expect(screen.getByRole('table', { name: 'People' })).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
    expect(root(container).getAttribute('data-fkc-view')).toBe('table');
  });

  it('renders the card layout for view="cards" even when the container is wide', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    ResizeObserverMock.width = 1200;
    const { container } = render(
      <DataTable view="cards" columns={columns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );

    expect(screen.queryByRole('table')).toBeNull();
    expect(within(screen.getByRole('list', { name: 'People' })).getAllByRole('listitem')).toHaveLength(3);
    expect(root(container).getAttribute('data-fkc-view')).toBe('cards');
  });

  it('keeps the responsive default when view is omitted', () => {
    const { container } = render(
      <DataTable columns={columns} rows={PEOPLE} getRowId={(row) => row.id} caption="People" />
    );

    expect(screen.getByRole('table', { name: 'People' })).toBeTruthy();
    expect(root(container).getAttribute('data-fkc-view')).toBe('auto');
  });
});

describe('T203 — compact sort control', () => {
  it('sorts from the Sort popover with no native select and shows the sort as a chip', () => {
    const { container } = render(
      <DataTable
        view="cards"
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        defaultSort={{ columnId: 'name', direction: 'asc' }}
      />
    );

    expect(container.querySelector('select')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Sort by' }));
    const menu = container.ownerDocument.querySelector('.fkc-data-table__sort-menu') as HTMLElement;
    const name = within(menu).getByRole('button', { name: 'Name' });
    expect(name.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(name);
    expect(within(menu).getByRole('button', { name: 'Name' }).getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.fkc-filter-bar__chip-label')?.textContent).toBe('Name');
  });
});

describe('T204/T205 — library controls in the engine', () => {
  it('renders selection checkboxes through Checkbox', () => {
    const { container } = render(
      <DataTable
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        selection="multiple"
      />
    );
    expect(container.querySelectorAll('tbody .fkc-data-table__select-cell .fkc-checkbox')).toHaveLength(3);
  });

  it('renders inline editors through Input', () => {
    const editableColumns: DataTableColumn<Person>[] = [
      { ...columns[0]!, editable: true },
      columns[1]!,
      columns[2]!
    ];
    const { container } = render(
      <DataTable
        editing="cell"
        columns={editableColumns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
      />
    );
    fireEvent.doubleClick(
      container.querySelector<HTMLElement>('td[data-fkc-cell][data-fkc-row-index="0"][data-fkc-col-index="0"]')!
    );
    const input = screen.getByLabelText('Edit Name');
    expect(input.closest('.fkc-input')).toBeTruthy();
  });
});

describe('T1259 — grid row actions', () => {
  it('gives the row-actions cell a gridcell role', () => {
    const { container } = render(
      <DataTable
        grid
        columns={columns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        caption="People"
        rowActions={[{ id: 'open', label: 'Open', onSelect: vi.fn() }]}
      />
    );
    const cell = container.querySelector('tbody td.fkc-data-table__row-actions');
    expect(cell).toBeTruthy();
    expect(cell!.getAttribute('role')).toBe('gridcell');
    expect(within(screen.getByRole('grid', { name: 'People' })).getAllByRole('gridcell')).toHaveLength(12);
  });
});

describe('T810 — card field alignment', () => {
  const cardColumns: DataTableColumn<Person>[] = [
    { ...columns[0]!, priority: 1 },
    { ...columns[1]!, priority: 2 },
    { ...columns[2]!, priority: 3 }
  ];

  it('keeps selection and row actions in the header, outside the label/value fields', () => {
    const { container } = render(
      <DataTable
        columns={cardColumns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        view="cards"
        caption="People"
        selection="multiple"
        rowActions={[{ id: 'open', label: 'Open', onSelect: vi.fn() }]}
      />
    );
    const card = container.querySelector('.fkc-data-table__card') as HTMLElement;
    const head = card.querySelector('.fkc-data-table__card-head') as HTMLElement;
    expect(head.querySelector('input[type="checkbox"]')).not.toBeNull();
    expect(within(head).getByRole('button', { name: 'Row actions 1' })).toBeTruthy();
    expect(card.querySelector('.fkc-data-table__card-field input')).toBeNull();
    expect(card.querySelector('.fkc-data-table__card-field button')).toBeNull();
  });

  it('exposes the column alignment on card values so numeric digits stay tabular', () => {
    const { container } = render(
      <DataTable
        columns={cardColumns}
        rows={PEOPLE}
        getRowId={(row) => row.id}
        view="cards"
        caption="People"
      />
    );
    expect(container.querySelector('[data-fkc-col-id="age"]')!.getAttribute('data-fkc-align')).toBe('end');
  });

  it('gives every field one tokenised 2-column grid with wrapped, left-aligned values', () => {
    const root = path.join(__dirname, '..', '..', '..');
    const css = readFileSync(path.join(root, 'packages/styles/src/components/data-table.css'), 'utf8');
    expect(css).toMatch(/minmax\(6rem,\s*40%\)/);
    expect(css).toMatch(
      /--_card-label-width:\s*minmax\(calc\(var\(--fkc-space-12\) \* 2\),\s*40%\)/
    );
    expect(css).toMatch(
      /\.fkc-data-table__card-field\s*\{[^}]*grid-template-columns:\s*var\(--fkc-data-table-card-label-width,\s*var\(--_card-label-width\)\) 1fr/
    );
    // The title heads the card beside its controls: full width, its label kept for screen readers only.
    expect(css).not.toMatch(/\.fkc-data-table__card-title-field\s*\{[^}]*grid-template-columns/);
    expect(css).toMatch(/\.fkc-data-table__card-title-field > \.fkc-data-table__card-label\s*\{[^}]*clip-path:\s*inset\(50%\)/);
    expect(css).not.toMatch(/grid-template-columns:\s*minmax\(5rem,\s*auto\)/);
    expect(css).not.toMatch(/grid-template-columns:\s*auto 1fr/);
    expect(css).toMatch(/\.fkc-data-table__card-value\s*\{[^}]*text-align:\s*start/);
    expect(css).toMatch(/\.fkc-data-table__card-value\s*\{[^}]*font-variant-numeric:\s*tabular-nums/);
    expect(css).toMatch(/\.fkc-data-table__card-field dd\s*\{[^}]*overflow-wrap:\s*anywhere/);
  });
});
