// @vitest-environment jsdom
// DT6 — bugs found in the docs showcase and the visual contract of data-table.css.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DataTable, type DataTableColumn, type DataTableLoader } from '../src';

afterEach(cleanup);

type Person = { id: string; name: string; age: number };
const ROWS: Person[] = [
  { id: 'a', name: 'Ada', age: 36 },
  { id: 'b', name: 'Alan', age: 41 }
];
const COLUMNS: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, editable: true },
  { id: 'age', header: 'Age', cell: (row) => row.age, align: 'end' }
];

describe('DT6 — action consistency', () => {
  it('clears the selection after a synchronous bulk action', () => {
    const run = vi.fn();
    render(
      <DataTable
        columns={COLUMNS}
        data={ROWS}
        getRowId={(row) => row.id}
        selection="multiple"
        actions={{ bulk: [{ id: 'archive', label: 'Archive', run }] }}
      />
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
    expect(screen.getByRole('status').textContent).toBe('1 selected');

    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(run).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).toBeNull();
    expect((screen.getByRole('checkbox', { name: 'Select row 1' }) as HTMLInputElement).checked).toBe(
      false
    );
  });

  it('reloads a loader table after a synchronous row action', async () => {
    const loader: DataTableLoader<Person> = vi.fn(() => Promise.resolve({ rows: ROWS, total: 2 }));
    render(
      <DataTable
        columns={COLUMNS}
        data={loader}
        getRowId={(row) => row.id}
        actions={{ row: [{ id: 'touch', label: 'Touch', run: () => {} }] }}
      />
    );
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Row actions 1' }));
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Touch' }));
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(2));
  });

  it('does not reload when a synchronous action opts out with reload: false', async () => {
    const loader: DataTableLoader<Person> = vi.fn(() => Promise.resolve({ rows: ROWS, total: 2 }));
    render(
      <DataTable
        columns={COLUMNS}
        data={loader}
        getRowId={(row) => row.id}
        actions={{ row: [{ id: 'touch', label: 'Touch', reload: false, run: () => {} }] }}
      />
    );
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Row actions 1' }));
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Touch' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(loader).toHaveBeenCalledTimes(1);
  });
});

describe('DT6 — truncation tooltip', () => {
  it('keeps windowed text ellipsised and the full value available as a tooltip', () => {
    const css = readFileSync(
      path.join(__dirname, '..', '..', '..', 'packages/styles/src/components/data-table.css'),
      'utf8'
    );
    expect(css).toMatch(/\.fkc-data-table__wrap\[data-fkc-virtual\] tr\[data-fkc-row\] td[^}]*text-overflow:\s*ellipsis/);
    const showcase = readFileSync(
      path.join(__dirname, '..', '..', '..', 'apps/site/components/datatable-showcase.tsx'),
      'utf8'
    );
    expect(showcase).toMatch(/title=\{task\.due\}/);
    expect(showcase).toMatch(/title=\{`\$\{task\.owner\.name\}/);
  });
});

describe('DT6 — showcase export', () => {
  it('exports the filtered result, not the untouched source rows', () => {
    const source = readFileSync(
      path.join(__dirname, '..', '..', '..', 'apps/site/components/datatable-showcase.tsx'),
      'utf8'
    );
    expect(source).toMatch(/table\.current\?\.getQuery\(\)/);
    expect(source).toMatch(/rows\.filter\(\(task\) => matchesQuery\(task, query\)\)/);
    expect(source).toMatch(/function matchesQuery\(/);
    expect(source).toMatch(/\.\.\.source\.map\(\(task\) =>/);
  });
});

describe('DT6 — data-table.css visual tokens', () => {
  const css = readFileSync(
    path.join(__dirname, '..', '..', '..', 'packages/styles/src/components/data-table.css'),
    'utf8'
  );

  it('uses tokens for row height, zebra, hover and selected states', () => {
    expect(css).toMatch(/--_row-h:\s*var\(--fkc-size-44\)/);
    expect(css).toMatch(/--_zebra:\s*color-mix\(in srgb, var\(/);
    expect(css).toMatch(/--_header-shadow:\s*var\(--fkc-shadow-sm\)/);
    expect(css).toMatch(/--_pin-shadow:\s*var\(--fkc-shadow-sm\)/);
    expect(css).toMatch(
      /tr\[data-fkc-row\][^}]*min-block-size:\s*var\(--fkc-data-table-row-h, var\(--_row-h\)\)/
    );
    expect(css).toMatch(/nth-child\(even\)[^}]*var\(--fkc-data-table-zebra, var\(--_zebra\)\)/);
    expect(css).toMatch(
      /\[data-fkc-selected\][^}]*var\(--fkc-data-table-row-selected, var\(--_row-selected\)\)/
    );
  });

  it('keeps the header and pinned columns sticky with a tokenised shadow', () => {
    expect(css).toMatch(/\.fkc-data-table__header\s*\{[^}]*position:\s*sticky/);
    expect(css).toMatch(
      /\.fkc-data-table__header\s*\{[^}]*box-shadow:\s*var\(--fkc-data-table-header-shadow, var\(--_header-shadow\)\)/
    );
    expect(css).toMatch(
      /\[data-fkc-pin\][^}]*box-shadow:\s*var\(--fkc-data-table-pin-shadow, var\(--_pin-shadow\)\)/
    );
  });

  it('fits editors into the cell and shows the resize handle on hover or focus', () => {
    expect(css).toMatch(/\.fkc-data-table__edit\s*\{[^}]*min-inline-size:\s*0/);
    expect(css).toMatch(/\.fkc-data-table__edit-input\s*\{[^}]*box-sizing:\s*border-box/);
    expect(css).toMatch(/\.fkc-data-table__resize:hover::after[^}]*var\(--fkc-color-focus\)/);
    expect(css).toMatch(/\.fkc-data-table__resize:focus-visible::after[^}]*var\(--fkc-color-focus\)/);
  });

  it('aligns the toolbar and pagination with tokenised spacing', () => {
    expect(css).toMatch(/\.fkc-data-table__toolbar\s*\{[^}]*gap:\s*var\(--fkc-space-2\)/);
    expect(css).toMatch(/\.fkc-data-table__pagination\s*\{[^}]*padding-block-start:\s*var\(--fkc-space-3\)/);
    expect(css).toMatch(/\.fkc-data-table__cell:focus-visible\s*\{[^}]*var\(--fkc-color-focus\)/);
  });
});
