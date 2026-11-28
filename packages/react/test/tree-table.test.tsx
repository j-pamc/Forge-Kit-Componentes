/**
 * Spec tests — TreeTable (spec/components/TreeTable.md; contract: src/TreeTable/component.json)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { FilterBar, ForgeKCProvider, TreeTable } from '../src';
import { fieldsFromColumns } from '../src/TreeTable';

afterEach(cleanup);

const COLUMNS = [
  { id: 'name', header: 'Item' },
  { id: 'cost', header: 'Cost', align: 'end' as const }
];

const ROWS = [
  {
    id: 'dev',
    cells: { name: 'Development', cost: '120' },
    children: [
      { id: 'fe', cells: { name: 'Frontend', cost: '70' } },
      { id: 'be', cells: { name: 'Backend', cost: '50' } }
    ]
  },
  { id: 'ops', cells: { name: 'Operations', cost: '30' } }
];

const filterFields = fieldsFromColumns(COLUMNS);

const css = readFileSync(
  path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'tree-table.css'),
  'utf8'
);

const rowEl = (text: string) => {
  const row = screen.getByText(text).closest('tr');
  if (!row) throw new Error(`row ${text} not found`);
  return row as HTMLElement;
};

const cellEl = (text: string, columnId = 'name') => {
  const cell = rowEl(text).querySelector<HTMLElement>(`td[data-fkc-col="${columnId}"]`);
  if (!cell) throw new Error(`cell ${text}/${columnId} not found`);
  return cell;
};

describe('TreeTable — structure and ARIA (behaviour 1)', () => {
  it('renders a treegrid with a name, caption, headers and hierarchical row attributes', () => {
    render(
      <TreeTable
        label="Budget"
        caption="Project budget"
        columns={COLUMNS}
        rows={ROWS}
        defaultExpanded={['dev']}
      />
    );

    const grid = screen.getByRole('treegrid', { name: 'Budget' });
    expect(grid.tagName).toBe('TABLE');
    expect(grid.className).toContain('fkc-tree-table__table');
    expect(screen.getByText('Project budget').className).toContain('fkc-tree-table__caption');

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(2);
    expect(headers[0]!.textContent).toBe('Item');
    expect(headers[0]!.getAttribute('scope')).toBe('col');
    expect(headers[1]!.getAttribute('data-fkc-align')).toBe('end');

    const dev = rowEl('Development');
    expect(dev.getAttribute('role')).toBe('row');
    expect(dev.getAttribute('aria-level')).toBe('1');
    expect(dev.getAttribute('aria-setsize')).toBe('2');
    expect(dev.getAttribute('aria-posinset')).toBe('1');
    expect(dev.getAttribute('aria-expanded')).toBe('true');

    const frontend = rowEl('Frontend');
    expect(frontend.getAttribute('aria-level')).toBe('2');
    expect(frontend.getAttribute('aria-setsize')).toBe('2');
    expect(frontend.getAttribute('aria-posinset')).toBe('1');
    expect(frontend.hasAttribute('aria-expanded')).toBe(false);

    const operations = rowEl('Operations');
    expect(operations.getAttribute('aria-posinset')).toBe('2');
  });

  it('renders only visible rows and exposes an indent plus a named expand button', () => {
    render(<TreeTable label="Budget" columns={COLUMNS} rows={ROWS} />);

    expect(screen.queryByText('Frontend')).toBeNull();
    expect(screen.queryByText('Backend')).toBeNull();

    const dev = rowEl('Development');
    const first = within(dev).getAllByRole('gridcell')[0]!;
    expect(first.querySelector('.fkc-tree-table__indent')).toBeTruthy();
    expect(within(dev).getByRole('button', { name: 'Expand row' })).toBeTruthy();

    fireEvent.click(within(dev).getByRole('button', { name: 'Expand row' }));
    expect(dev.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Frontend')).toBeTruthy();
    expect(within(dev).getByRole('button', { name: 'Collapse row' })).toBeTruthy();
    expect(rowEl('Frontend').querySelector('.fkc-tree-table__spacer')).toBeTruthy();
  });

  it('defaults the accessible name to the registry text and accepts the provider override', () => {
    const { unmount } = render(<TreeTable columns={COLUMNS} rows={ROWS} />);
    expect(screen.getByRole('treegrid').getAttribute('aria-label')).toBe('Tree table');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'treeTable.label': 'From provider' }}>
        <TreeTable columns={COLUMNS} rows={ROWS} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('treegrid').getAttribute('aria-label')).toBe('From provider');
  });
});

describe('TreeTable — keyboard (behaviour 2)', () => {
  it('keeps a single gridcell in the tab order', () => {
    render(<TreeTable label="Budget" columns={COLUMNS} rows={ROWS} />);
    const tabbable = document.querySelectorAll('[role="gridcell"][tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(cellEl('Development', 'name'));
  });

  it('ArrowDown and ArrowUp move between visible rows', () => {
    render(
      <TreeTable label="Budget" columns={COLUMNS} rows={ROWS} defaultExpanded={['dev']} />
    );
    fireEvent.keyDown(cellEl('Development'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cellEl('Frontend'));
    expect(cellEl('Frontend').getAttribute('tabindex')).toBe('0');
    expect(cellEl('Development').getAttribute('tabindex')).toBe('-1');

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cellEl('Backend'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(cellEl('Frontend'));
  });

  it('ArrowRight expands a closed branch, then moves into the cells', () => {
    render(<TreeTable label="Budget" columns={COLUMNS} rows={ROWS} />);
    const dev = rowEl('Development');
    expect(dev.getAttribute('aria-expanded')).toBe('false');

    fireEvent.keyDown(cellEl('Development'), { key: 'ArrowRight' });
    expect(dev.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(cellEl('Development'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cellEl('Development', 'cost'));
  });

  it('ArrowLeft collapses the branch or moves out to the parent row', () => {
    render(
      <TreeTable label="Budget" columns={COLUMNS} rows={ROWS} defaultExpanded={['dev']} />
    );

    fireEvent.keyDown(cellEl('Frontend'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(cellEl('Development'));

    fireEvent.keyDown(cellEl('Development', 'cost'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(cellEl('Development', 'name'));

    fireEvent.keyDown(cellEl('Development'), { key: 'ArrowLeft' });
    expect(rowEl('Development').getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Frontend')).toBeNull();
  });

  it('mirrors the expand and collapse arrows under dir=rtl', () => {
    render(
      <div dir="rtl">
        <TreeTable label="Budget" columns={COLUMNS} rows={ROWS} />
      </div>
    );

    fireEvent.keyDown(cellEl('Development'), { key: 'ArrowLeft' });
    expect(rowEl('Development').getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(cellEl('Development'), { key: 'ArrowRight' });
    expect(rowEl('Development').getAttribute('aria-expanded')).toBe('false');
  });

  it('Home and End jump to the first and last visible row', () => {
    render(
      <TreeTable label="Budget" columns={COLUMNS} rows={ROWS} defaultExpanded={['dev']} />
    );

    fireEvent.keyDown(cellEl('Frontend'), { key: 'End' });
    expect(document.activeElement).toBe(cellEl('Operations', 'name'));

    fireEvent.keyDown(cellEl('Operations'), { key: 'Home' });
    expect(document.activeElement).toBe(cellEl('Development', 'name'));
  });

  it('Enter and Space select the row and announce it with aria-selected', () => {
    const onSelect = vi.fn();
    render(<TreeTable label="Budget" columns={COLUMNS} rows={ROWS} onSelect={onSelect} />);

    fireEvent.keyDown(cellEl('Operations'), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('ops');
    expect(rowEl('Operations').getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(cellEl('Development'), { key: ' ' });
    expect(onSelect).toHaveBeenCalledWith('dev');
    expect(rowEl('Development').getAttribute('aria-selected')).toBe('true');
  });

  it('applies controlled selected and fires onSelect with the canonical names', () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <TreeTable label="Budget" columns={COLUMNS} rows={ROWS} selected="dev" onSelect={onSelect} />
    );

    expect(rowEl('Development').getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(cellEl('Operations'), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('ops');
    expect(rowEl('Development').getAttribute('aria-selected')).toBe('true');

    rerender(
      <TreeTable label="Budget" columns={COLUMNS} rows={ROWS} selected="ops" onSelect={onSelect} />
    );
    expect(rowEl('Operations').getAttribute('aria-selected')).toBe('true');
  });

  it('reports expanded changes and respects the controlled expanded list', () => {
    const onExpandedChange = vi.fn();
    const { rerender } = render(
      <TreeTable
        label="Budget"
        columns={COLUMNS}
        rows={ROWS}
        onExpandedChange={onExpandedChange}
      />
    );

    fireEvent.keyDown(cellEl('Development'), { key: 'ArrowRight' });
    expect(onExpandedChange).toHaveBeenCalledWith(['dev']);
    expect(rowEl('Development').getAttribute('aria-expanded')).toBe('true');

    onExpandedChange.mockClear();
    rerender(
      <TreeTable
        label="Budget"
        columns={COLUMNS}
        rows={ROWS}
        expanded={[]}
        onExpandedChange={onExpandedChange}
      />
    );
    fireEvent.keyDown(cellEl('Development'), { key: 'ArrowRight' });
    expect(onExpandedChange).toHaveBeenCalledWith(['dev']);
    expect(rowEl('Development').getAttribute('aria-expanded')).toBe('false');
  });
});

describe('TreeTable — reflow and horizontal scrolling (behaviour 3)', () => {
  it('scrolls inside its own container and wraps long cell text', () => {
    expect(css).toContain('min-inline-size: 0');
    expect(css).toContain('max-inline-size: 100%');
    expect(css).toContain('overflow-x: auto');
    expect(css).toContain('white-space: normal');
    expect(css).toContain('overflow-wrap: anywhere');
  });

  it('keeps the scroll wrapper inside the root', () => {
    render(<TreeTable label="Budget" columns={COLUMNS} rows={ROWS} />);
    const root = screen.getByRole('treegrid').closest('.fkc-tree-table')!;
    expect(root.querySelector('.fkc-tree-table__scroll')?.contains(screen.getByRole('treegrid'))).toBe(
      true
    );
  });
});

describe('TreeTable — selection marker (behaviour 4)', () => {
  it('shows aria-selected plus a shape marker and hidden selected text, never color alone', () => {
    render(
      <TreeTable
        label="Budget"
        columns={COLUMNS}
        rows={ROWS}
        defaultSelected="ops"
      />
    );

    const operations = rowEl('Operations');
    expect(operations.getAttribute('aria-selected')).toBe('true');
    expect(rowEl('Development').getAttribute('aria-selected')).toBe('false');
    expect(operations.querySelector('.fkc-tree-table__marker')).toBeTruthy();
    expect(within(operations).getByText('Selected')).toBeTruthy();
    expect(css).toContain(
      '.fkc-tree-table__row[data-fkc-selected] .fkc-tree-table__marker::after'
    );
    expect(css).toContain('content: ""');
  });
});

describe('TreeTable — audit fixes', () => {
  it('collapsing the branch that holds the active cell moves the cursor to the parent row', () => {
    render(<TreeTable label="Budget" columns={COLUMNS} rows={ROWS} defaultExpanded={['dev']} />);
    const front = screen.getByRole('row', { name: /Frontend/ });
    const cell = front.querySelector('[role="gridcell"]') as HTMLElement;
    cell.focus();
    fireEvent.keyDown(cell, { key: 'ArrowLeft' });
    const parent = screen.getByRole('row', { name: /Development/ });
    fireEvent.keyDown(parent.querySelector('[role="gridcell"]') as HTMLElement, { key: 'ArrowLeft' });
    expect(screen.queryByRole('row', { name: /Frontend/ })).toBeNull();
  });
});

describe('TreeTable — filterBar', () => {
  it('renders the composed filter bar with the result count', () => {
    render(
      <TreeTable
        label="Budget"
        columns={COLUMNS}
        rows={ROWS}
        filterBar={<FilterBar fields={filterFields} />}
      />
    );
    expect(screen.getByRole('group', { name: 'Fields' })).toBeTruthy();
    expect(screen.getByText('4 results')).toBeTruthy();
  });

  it('hides non-matching rows and keeps their ancestors visible', () => {
    render(
      <TreeTable
        label="Budget"
        columns={COLUMNS}
        rows={ROWS}
        filterBar={<FilterBar fields={filterFields} />}
        filters={{
          search: '',
          filters: [{ field: 'name', operator: 'contains', value: 'Front' }]
        }}
      />
    );
    expect(screen.getByText('Development')).toBeTruthy();
    expect(screen.getByText('Frontend')).toBeTruthy();
    expect(screen.queryByText('Backend')).toBeNull();
    expect(screen.queryByText('Operations')).toBeNull();
    expect(rowEl('Development').getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('1 results')).toBeTruthy();
  });

  it('filters without a bar, so an external FilterBar can drive the table', () => {
    render(
      <TreeTable
        label="Budget"
        columns={COLUMNS}
        rows={ROWS}
        filters={{
          search: '',
          filters: [{ field: 'name', operator: 'contains', value: 'Front' }]
        }}
      />
    );
    expect(screen.getByText('Frontend')).toBeTruthy();
    expect(screen.queryByText('Backend')).toBeNull();
    expect(screen.queryByText('Operations')).toBeNull();
  });

  it('calls onFiltersChange when a quick filter is chosen', () => {
    const onFiltersChange = vi.fn();
    render(
      <TreeTable
        label="Budget"
        columns={COLUMNS}
        rows={ROWS}
        filterBar={
          <FilterBar
            fields={filterFields}
            quickFilters={[
              {
                label: 'Frontend only',
                state: {
                  search: '',
                  filters: [{ field: 'name', operator: 'contains', value: 'Front' }]
                }
              }
            ]}
          />
        }
        onFiltersChange={onFiltersChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Frontend only' }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      search: '',
      filters: [{ field: 'name', operator: 'contains', value: 'Front' }]
    });
    expect(screen.getByText('Frontend')).toBeTruthy();
    expect(screen.queryByText('Operations')).toBeNull();
  });
});

describe('TreeTable — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { TreeTable: { label: 'From config' } } } }}>
        <TreeTable columns={COLUMNS} rows={ROWS} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('treegrid', { name: 'From config' })).toBeTruthy();
  });

  it('classNames.root and style land on the root', () => {
    const { container } = render(
      <TreeTable columns={COLUMNS} rows={ROWS} classNames={{ root: 'my-tree' }} style={{ marginTop: 4 }} />
    );
    const root = container.querySelector('.my-tree') as HTMLElement;
    expect(root.className).toContain('fkc-tree-table');
    expect(root.style.marginTop).toBe('4px');
  });

  it('unstyled drops the legacy base class but keeps ARIA', () => {
    render(<TreeTable columns={COLUMNS} rows={ROWS} unstyled className="app-tree" />);
    const root = document.querySelector('.app-tree') as HTMLElement;
    expect(root.className.split(' ')).not.toContain('fkc-tree-table');
    expect(root.querySelector('[role="treegrid"]')).toBeTruthy();
  });
});
