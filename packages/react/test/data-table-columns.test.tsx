// @vitest-environment jsdom
// Column tools of DataTable: the Columns menu (show, hide, reorder), resizing and pinning.
// Spec: spec/components/DataTable.md (columnMenu, column.resizable, column.pin).
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { DataTable, type DataTableColumn } from '../src';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

type Person = { id: string; name: string; age: number; city: string };
const ROWS: Person[] = [
  { id: 'a', name: 'Ada', age: 36, city: 'Luanda' },
  { id: 'b', name: 'Alan', age: 41, city: 'Huambo' }
];

const base: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name },
  { id: 'age', header: 'Age', cell: (row) => row.age },
  { id: 'city', header: 'City', cell: (row) => row.city }
];

const headers = (container: HTMLElement) =>
  [...container.querySelectorAll('thead th.fkc-data-table__header')].map((th) => th.textContent?.trim());

const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'Columns' }));

describe('DataTable columnMenu', () => {
  it('is absent by default and present with columnMenu', () => {
    const { rerender } = render(<DataTable columns={base} data={ROWS} getRowId={(r) => r.id} />);
    expect(screen.queryByRole('button', { name: 'Columns' })).toBeNull();
    rerender(<DataTable columns={base} data={ROWS} getRowId={(r) => r.id} columnMenu />);
    expect(screen.getByRole('button', { name: 'Columns' })).toBeTruthy();
  });

  it('hides and shows a column from its checkbox', () => {
    const { container } = render(<DataTable columns={base} data={ROWS} getRowId={(r) => r.id} columnMenu />);
    openMenu();
    const age = screen.getByRole('checkbox', { name: 'Age' }) as HTMLInputElement;
    expect(age.checked).toBe(true);
    fireEvent.click(age);
    expect(headers(container)).toEqual(['Name', 'City']);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Age' }));
    expect(headers(container)).toEqual(['Name', 'Age', 'City']);
  });

  it('keeps at least one column visible', () => {
    const { container } = render(
      <DataTable columns={base.slice(0, 2)} data={ROWS} getRowId={(r) => r.id} columnMenu />
    );
    openMenu();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Name' }));
    const last = screen.getByRole('checkbox', { name: 'Age' }) as HTMLInputElement;
    expect(last.disabled).toBe(true);
    expect(headers(container)).toEqual(['Age']);
  });

  it('moves a column left and right with buttons that have names', () => {
    const { container } = render(<DataTable columns={base} data={ROWS} getRowId={(r) => r.id} columnMenu />);
    openMenu();
    expect((screen.getByRole('button', { name: 'Move Name left' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Move City left' }));
    expect(headers(container)).toEqual(['Name', 'City', 'Age']);
    fireEvent.click(screen.getByRole('button', { name: 'Move Name right' }));
    expect(headers(container)).toEqual(['City', 'Name', 'Age']);
  });

  it('adds a column filter from the menu and opens its FilterBar chip editor', async () => {
    render(<DataTable columns={base} data={ROWS} getRowId={(r) => r.id} columnMenu />);
    openMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Filter by Name' }));

    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Operator' })).toBeTruthy());
    expect(screen.getByRole('button', { name: /Edit Name:/ })).toBeTruthy();
  });

  it('can offer only some tools', () => {
    render(
      <DataTable columns={base} data={ROWS} getRowId={(r) => r.id} columnMenu={{ reorder: false }} />
    );
    openMenu();
    expect(screen.getAllByRole('checkbox')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /Move/ })).toBeNull();
  });

  it('is saved and restored with persist', async () => {
    const first = render(
      <DataTable columns={base} data={ROWS} getRowId={(r) => r.id} columnMenu persist="cols" />
    );
    openMenu();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Age' }));
    fireEvent.click(screen.getByRole('button', { name: 'Move City left' }));
    await waitFor(() => expect(window.localStorage.getItem('fkc:datatable:cols')).toContain('"hidden":["age"]'));
    first.unmount();

    const second = render(
      <DataTable columns={base} data={ROWS} getRowId={(r) => r.id} columnMenu persist="cols" />
    );
    await waitFor(() => expect(headers(second.container)).toEqual(['City', 'Name']));
  });
});

describe('DataTable resizable columns', () => {
  const resizable: DataTableColumn<Person>[] = [
    { ...base[0]!, resizable: true, width: '10rem' },
    base[1]!,
    base[2]!
  ];

  it('gives only resizable columns a named separator handle', () => {
    const { container } = render(<DataTable columns={resizable} data={ROWS} getRowId={(r) => r.id} />);
    const handles = container.querySelectorAll('[role="separator"]');
    expect(handles).toHaveLength(1);
    expect(handles[0]!.getAttribute('aria-label')).toBe('Resize Name');
    expect(handles[0]!.getAttribute('aria-orientation')).toBe('vertical');
    expect((handles[0] as HTMLElement).tabIndex).toBe(0);
  });

  it('resizes with the arrow keys and resets with Escape or a double click', () => {
    const { container } = render(<DataTable columns={resizable} data={ROWS} getRowId={(r) => r.id} />);
    const handle = container.querySelector('[role="separator"]') as HTMLElement;
    const th = () => container.querySelector('thead th.fkc-data-table__header') as HTMLElement;
    expect(th().style.inlineSize).toBe('10rem');

    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    const grown = th().style.inlineSize;
    expect(grown).toMatch(/px$/);
    const grownPx = Number.parseFloat(grown);
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(Number.parseFloat(th().style.inlineSize)).toBeGreaterThan(grownPx);
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(Number.parseFloat(th().style.inlineSize)).toBeLessThan(grownPx);

    fireEvent.doubleClick(handle);
    expect(th().style.inlineSize).toBe('10rem');
  });

  it('never goes below a minimum width', () => {
    const { container } = render(<DataTable columns={resizable} data={ROWS} getRowId={(r) => r.id} />);
    const handle = container.querySelector('[role="separator"]') as HTMLElement;
    // 10rem starts at 160px and each ArrowLeft removes 16px, so 12 steps drive well past
    // the 32px floor without firing 200 re-renders on a busy worker.
    for (let i = 0; i < 12; i += 1) fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    const th = container.querySelector('thead th.fkc-data-table__header') as HTMLElement;
    expect(Number.parseFloat(th.style.inlineSize)).toBeGreaterThanOrEqual(32);
  });

  it('swaps the arrows under dir=rtl', () => {
    document.documentElement.dir = 'rtl';
    try {
      const { container } = render(<DataTable columns={resizable} data={ROWS} getRowId={(r) => r.id} />);
      const handle = container.querySelector('[role="separator"]') as HTMLElement;
      const th = container.querySelector('thead th.fkc-data-table__header') as HTMLElement;
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      const afterRight = Number.parseFloat(th.style.inlineSize);
      fireEvent.keyDown(handle, { key: 'ArrowLeft' });
      fireEvent.keyDown(handle, { key: 'ArrowLeft' });
      expect(Number.parseFloat(th.style.inlineSize)).toBeGreaterThan(afterRight);
    } finally {
      document.documentElement.dir = '';
    }
  });

  it('keeps the width with persist', async () => {
    const first = render(
      <DataTable columns={resizable} data={ROWS} getRowId={(r) => r.id} persist="w" />
    );
    const handle = first.container.querySelector('[role="separator"]') as HTMLElement;
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    await waitFor(() => expect(window.localStorage.getItem('fkc:datatable:w')).toContain('"widths"'));
    const stored = Number.parseFloat(
      (first.container.querySelector('thead th.fkc-data-table__header') as HTMLElement).style.inlineSize
    );
    first.unmount();
    const second = render(<DataTable columns={resizable} data={ROWS} getRowId={(r) => r.id} persist="w" />);
    await waitFor(() =>
      expect(
        Number.parseFloat((second.container.querySelector('thead th.fkc-data-table__header') as HTMLElement).style.inlineSize)
      ).toBe(stored)
    );
  });
});

describe('DataTable pinned columns', () => {
  it('marks header and body cells of a pinned column with its side', () => {
    const columns: DataTableColumn<Person>[] = [
      { ...base[0]!, pin: 'start' },
      base[1]!,
      { ...base[2]!, pin: 'end' }
    ];
    const { container } = render(<DataTable columns={columns} data={ROWS} getRowId={(r) => r.id} />);
    const ths = container.querySelectorAll('thead th.fkc-data-table__header');
    expect(ths[0]!.getAttribute('data-fkc-pin')).toBe('start');
    expect(ths[1]!.hasAttribute('data-fkc-pin')).toBe(false);
    expect(ths[2]!.getAttribute('data-fkc-pin')).toBe('end');
    const cells = container.querySelectorAll('tbody tr:first-child td.fkc-data-table__cell');
    expect(cells[0]!.getAttribute('data-fkc-pin')).toBe('start');
    expect(cells[2]!.getAttribute('data-fkc-pin')).toBe('end');
    expect((ths[0] as HTMLElement).style.getPropertyValue('--fkc-data-table-pin-offset')).not.toBe('');
  });

  it('is not applied in the card layout', () => {
    const columns: DataTableColumn<Person>[] = [{ ...base[0]!, pin: 'start' }, base[1]!];
    const { container } = render(
      <DataTable columns={columns} data={ROWS} getRowId={(r) => r.id} view="cards" />
    );
    expect(container.querySelector('[data-fkc-pin]')).toBeNull();
    expect(within(container).getAllByText('Ada').length).toBeGreaterThan(0);
  });
});
