/**
 * Spec tests — Tree (spec/components/Tree.md; contract: src/Tree/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { FilterBar, ForgeKCProvider, Tree, type TreeNode } from '../src';

afterEach(cleanup);

const NODES: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      { id: 'app', label: 'app.tsx' },
      { id: 'index', label: 'index.ts' }
    ]
  },
  { id: 'readme', label: 'README.md' },
  { id: 'docs', label: 'docs', children: [{ id: 'guide', label: 'guide.md' }] }
];

const item = (text: string) => {
  const element = screen.getByText(text).closest<HTMLElement>('[role="treeitem"]');
  if (!element) throw new Error(`treeitem ${text} not found`);
  return element;
};

describe('Tree — structure and ARIA', () => {
  it('root is a tree with the label prop as accessible name', () => {
    render(<Tree label="Files" items={NODES} />);
    const tree = screen.getByRole('tree');
    expect(tree.tagName).toBe('DIV');
    expect(tree.className).toContain('fkc-tree');
    expect(tree.getAttribute('aria-label')).toBe('Files');
    expect(tree.getAttribute('data-fkc-size')).toBe('md');
  });

  it('defaults the accessible name to the registry text (tree.label)', () => {
    render(<Tree items={NODES} />);
    expect(screen.getByRole('tree').getAttribute('aria-label')).toBe('Tree');
  });

  it('treeitem carries level, setsize, posinset, expanded and selected', () => {
    render(<Tree label="Files" items={NODES} defaultExpanded={['src']} />);
    const src = item('src');
    expect(src.getAttribute('role')).toBe('treeitem');
    expect(src.getAttribute('aria-level')).toBe('1');
    expect(src.getAttribute('aria-setsize')).toBe('3');
    expect(src.getAttribute('aria-posinset')).toBe('1');
    expect(src.getAttribute('aria-expanded')).toBe('true');
    expect(src.getAttribute('aria-selected')).toBe('false');

    const readme = item('README.md');
    expect(readme.getAttribute('aria-posinset')).toBe('2');
    expect(readme.hasAttribute('aria-expanded')).toBe(false);

    const app = item('app.tsx');
    expect(app.getAttribute('aria-level')).toBe('2');
    expect(app.getAttribute('aria-setsize')).toBe('2');
    expect(app.getAttribute('aria-posinset')).toBe('1');
  });

  it('children sit inside a role group', () => {
    render(<Tree label="Files" items={NODES} defaultExpanded={['src']} />);
    const group = item('src').querySelector('[role="group"]');
    expect(group).toBeTruthy();
    expect(group!.className).toContain('fkc-tree__group');
    expect(group!.textContent).toContain('app.tsx');
    expect(group!.textContent).toContain('index.ts');
  });

  it('size maps to the data attribute', () => {
    const { rerender } = render(<Tree items={NODES} size="sm" />);
    expect(screen.getByRole('tree').getAttribute('data-fkc-size')).toBe('sm');
    rerender(<Tree items={NODES} />);
    expect(screen.getByRole('tree').getAttribute('data-fkc-size')).toBe('md');
  });
});

describe('Tree — roving tabindex and navigation', () => {
  it('only one treeitem is in the tab order', () => {
    render(<Tree label="Files" items={NODES} />);
    const all = screen.getAllByRole('treeitem');
    const tabbable = all.filter((node) => node.getAttribute('tabindex') === '0');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(item('src'));
  });

  it('ArrowDown and ArrowUp move between visible nodes', () => {
    render(<Tree label="Files" items={NODES} />);
    fireEvent.keyDown(item('src'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item('README.md'));
    expect(item('README.md').getAttribute('tabindex')).toBe('0');
    expect(item('src').getAttribute('tabindex')).toBe('-1');

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item('docs'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(item('README.md'));
  });

  it('ArrowRight expands a closed branch, then moves to the first child', () => {
    render(<Tree label="Files" items={NODES} />);
    const src = item('src');
    expect(src.getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(src, { key: 'ArrowRight' });
    expect(src.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(src, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(item('app.tsx'));
  });

  it('ArrowLeft collapses an open branch or moves to the parent', () => {
    render(<Tree label="Files" items={NODES} defaultExpanded={['src']} />);
    fireEvent.keyDown(item('app.tsx'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(item('src'));

    fireEvent.keyDown(item('src'), { key: 'ArrowLeft' });
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('app.tsx')).toBeNull();
  });

  it('mirrors ArrowRight and ArrowLeft under dir=rtl', () => {
    render(
      <div dir="rtl">
        <Tree label="Files" items={NODES} />
      </div>
    );
    const src = item('src');
    fireEvent.keyDown(src, { key: 'ArrowLeft' });
    expect(src.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(src, { key: 'ArrowRight' });
    expect(src.getAttribute('aria-expanded')).toBe('false');
  });

  it('Home and End go to the first and last visible node', () => {
    render(<Tree label="Files" items={NODES} defaultExpanded={['src']} />);
    fireEvent.keyDown(item('src'), { key: 'End' });
    expect(document.activeElement).toBe(item('docs'));
    fireEvent.keyDown(item('docs'), { key: 'Home' });
    expect(document.activeElement).toBe(item('src'));
  });

  it('* expands every sibling branch', () => {
    render(<Tree label="Files" items={NODES} />);
    fireEvent.keyDown(item('README.md'), { key: '*' });
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(item('docs').getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('guide.md')).toBeTruthy();
  });

  it('Enter selects and Space selects plus toggles the checkbox', () => {
    const onSelect = vi.fn();
    const onChange = vi.fn();
    const { rerender } = render(
      <Tree label="Files" items={NODES} checkable onSelect={onSelect} onChange={onChange} />
    );
    fireEvent.keyDown(item('README.md'), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('readme');
    expect(item('README.md').getAttribute('aria-selected')).toBe('true');
    expect(onChange).not.toHaveBeenCalled();

    rerender(
      <Tree label="Files" items={NODES} checkable onSelect={onSelect} onChange={onChange} />
    );
    fireEvent.keyDown(item('README.md'), { key: ' ' });
    expect(onSelect).toHaveBeenCalledWith('readme');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(item('README.md').getAttribute('aria-checked')).toBe('true');
  });

  it('applies controlled checked and fires onChange', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Tree
        label="Files"
        items={NODES}
        checkable
        checked={[]}
        onChange={onChange}
      />
    );

    fireEvent.keyDown(item('README.md'), { key: ' ' });
    expect(onChange).toHaveBeenCalledWith(['readme']);
    expect(item('README.md').getAttribute('aria-checked')).toBe('false');

    rerender(
      <Tree
        label="Files"
        items={NODES}
        checkable
        checked={['readme']}
        onChange={onChange}
      />
    );
    expect(item('README.md').getAttribute('aria-checked')).toBe('true');
  });

  it('reports expanded changes and respects the controlled expanded list', () => {
    const onExpandedChange = vi.fn();
    const { rerender } = render(
      <Tree label="Files" items={NODES} onExpandedChange={onExpandedChange} />
    );
    fireEvent.keyDown(item('src'), { key: 'ArrowRight' });
    expect(onExpandedChange).toHaveBeenCalledWith(['src']);
    expect(item('src').getAttribute('aria-expanded')).toBe('true');

    onExpandedChange.mockClear();
    rerender(<Tree label="Files" items={NODES} expanded={[]} onExpandedChange={onExpandedChange} />);
    fireEvent.keyDown(item('src'), { key: 'ArrowRight' });
    expect(onExpandedChange).toHaveBeenCalledWith(['src']);
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Tree — type-ahead', () => {
  it('focuses the next visible node that starts with the typed characters', () => {
    render(<Tree label="Files" items={NODES} />);
    fireEvent.keyDown(item('src'), { key: 'r' });
    expect(document.activeElement).toBe(item('README.md'));

    fireEvent.keyDown(item('README.md'), { key: 'd' });
    expect(document.activeElement).toBe(item('docs'));
  });

  it('skips disabled nodes while typing', () => {
    const nodes: TreeNode[] = [
      { id: 'a', label: 'alpha' },
      { id: 'b', label: 'beta', disabled: true },
      { id: 'c', label: 'bravo' }
    ];
    render(<Tree label="Files" items={nodes} />);
    fireEvent.keyDown(item('alpha'), { key: 'b' });
    expect(document.activeElement).toBe(item('bravo'));
  });
});

describe('Tree — disabled nodes and wrapping', () => {
  it('skips disabled nodes in navigation', () => {
    const nodes: TreeNode[] = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B', disabled: true },
      { id: 'c', label: 'C' }
    ];
    render(<Tree label="Files" items={nodes} />);
    fireEvent.keyDown(item('A'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item('C'));
    fireEvent.keyDown(item('C'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(item('A'));
  });

  it('cannot select a disabled node with the pointer or the keyboard', () => {
    const onSelect = vi.fn();
    const nodes: TreeNode[] = [
      { id: 'a', label: 'Alpha' },
      { id: 'b', label: 'Beta', disabled: true }
    ];
    render(<Tree label="Files" items={nodes} onSelect={onSelect} />);
    fireEvent.click(item('Beta'));
    fireEvent.keyDown(item('Beta'), { key: 'Enter' });
    expect(onSelect).not.toHaveBeenCalled();
    expect(item('Beta').getAttribute('aria-selected')).toBe('false');
  });

  it('wraps long labels instead of scrolling the page sideways', () => {
    const css = readFileSync(
      path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'tree.css'),
      'utf8'
    );
    expect(css).toContain('max-inline-size: 100%');
    expect(css).toContain('min-inline-size: 0');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).not.toMatch(/overflow-x/);
  });
});

describe('Tree — checkable state', () => {
  it('a parent shows mixed when only some descendants are checked', () => {
    render(
      <Tree
        label="Files"
        items={NODES}
        checkable
        defaultExpanded={['src']}
        defaultChecked={['app']}
      />
    );
    expect(item('src').getAttribute('aria-checked')).toBe('mixed');
    expect(item('app.tsx').getAttribute('aria-checked')).toBe('true');
    expect(item('index.ts').getAttribute('aria-checked')).toBe('false');
  });

  it('Space on a mixed parent checks the whole branch', () => {
    const onChange = vi.fn();
    render(
      <Tree
        label="Files"
        items={NODES}
        checkable
        defaultExpanded={['src']}
        defaultChecked={['app']}
        onChange={onChange}
      />
    );
    fireEvent.keyDown(item('src'), { key: ' ' });
    expect(onChange).toHaveBeenCalledTimes(1);
    const ids = onChange.mock.calls[0]![0] as string[];
    expect(ids).toEqual(expect.arrayContaining(['app', 'index', 'src']));
    expect(item('src').getAttribute('aria-checked')).toBe('true');
    expect(item('app.tsx').getAttribute('aria-checked')).toBe('true');
    expect(item('index.ts').getAttribute('aria-checked')).toBe('true');
  });

  it('renders the checkbox and toggle parts only where they apply', () => {
    render(<Tree label="Files" items={NODES} checkable defaultExpanded={['src']} />);
    expect(item('src').querySelector('.fkc-tree__toggle')).toBeTruthy();
    expect(item('src').querySelector('.fkc-tree__checkbox')).toBeTruthy();
    expect(item('app.tsx').querySelector('.fkc-tree__spacer')).toBeTruthy();
    expect(item('app.tsx').querySelector('.fkc-tree__label')!.textContent).toBe('app.tsx');
  });
});

describe('Tree — registry texts', () => {
  it('reads tree.label from the provider context', () => {
    render(
      <ForgeKCProvider texts={{ 'tree.label': 'From provider' }}>
        <Tree items={NODES} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('tree').getAttribute('aria-label')).toBe('From provider');
  });
});

describe('Tree — audit fixes', () => {
  it('unchecking one child unchecks its parent branch', () => {
    const onChange = vi.fn();
    render(<Tree label="Files" items={NODES} checkable defaultExpanded={['src']} defaultChecked={['src', 'app', 'index']} onChange={onChange} />);
    const app = screen.getAllByRole('treeitem').find((item) => item.textContent === 'app.tsx')!;
    app.focus();
    fireEvent.keyDown(app, { key: ' ' });
    const last = onChange.mock.calls.at(-1)![0] as string[];
    expect(last).toContain('index');
    expect(last).not.toContain('src');
    expect(last).not.toContain('app');
  });

  it('a parent listed in checked still reports mixed while leaves are partial (T1311)', () => {
    render(
      <Tree
        label="Files"
        items={NODES}
        checkable
        defaultExpanded={['src']}
        checked={['src', 'app']}
      />
    );
    expect(item('src').getAttribute('aria-checked')).toBe('mixed');
    expect(item('app.tsx').getAttribute('aria-checked')).toBe('true');
    expect(item('index.ts').getAttribute('aria-checked')).toBe('false');
  });

  it('collapsing the branch that holds focus moves focus to the nearest visible ancestor', () => {
    const nodes: TreeNode[] = [
      { id: 'first', label: 'first' },
      { id: 'src', label: 'src', children: [{ id: 'app', label: 'app.tsx' }] }
    ];
    const { rerender } = render(
      <Tree label="Files" items={nodes} defaultExpanded={['src']} />
    );
    item('app.tsx').focus();
    expect(document.activeElement).toBe(item('app.tsx'));

    rerender(<Tree label="Files" items={nodes} expanded={[]} />);
    expect(screen.queryByText('app.tsx')).toBeNull();
    expect(document.activeElement).toBe(item('src'));
  });
});

const TABLE_COLUMNS = [
  { id: 'name', header: 'Item' },
  { id: 'cost', header: 'Cost', align: 'end' as const }
];

const TABLE_NODES: TreeNode[] = [
  {
    id: 'dev',
    label: 'Development',
    cells: { name: 'Development', cost: '120' },
    children: [
      { id: 'fe', label: 'Frontend', cells: { name: 'Frontend', cost: '70' } },
      { id: 'be', label: 'Backend', cells: { name: 'Backend', cost: '50' } }
    ]
  },
  { id: 'ops', label: 'Operations', cells: { name: 'Operations', cost: '30' } }
];

const tableFields = TABLE_COLUMNS.map((column) => ({
  id: column.id,
  label: column.header,
  type: 'text' as const,
  get: (node: TreeNode) => node.cells?.[column.id]
}));

const gridRow = (text: string) => {
  const row = screen.getByText(text).closest('tr');
  if (!row) throw new Error(`row ${text} not found`);
  return row as HTMLElement;
};

const gridCell = (text: string, columnId = 'name') => {
  const cell = gridRow(text).querySelector<HTMLElement>(`td[data-fkc-col="${columnId}"]`);
  if (!cell) throw new Error(`cell ${text}/${columnId} not found`);
  return cell;
};

describe('Tree — columns (treegrid mode)', () => {
  it('renders a treegrid with caption, headers and hierarchical rows', () => {
    render(
      <Tree
        label="Budget"
        caption="Project budget"
        columns={TABLE_COLUMNS}
        items={TABLE_NODES}
        defaultExpanded={['dev']}
      />
    );

    const grid = screen.getByRole('treegrid', { name: 'Budget' });
    expect(grid.tagName).toBe('TABLE');
    expect(grid.className).toContain('fkc-tree__table');
    expect(screen.getByText('Project budget').className).toContain('fkc-tree__caption');

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(2);
    expect(headers[0]!.textContent).toBe('Item');
    expect(headers[0]!.getAttribute('scope')).toBe('col');
    expect(headers[1]!.getAttribute('data-fkc-align')).toBe('end');

    const dev = gridRow('Development');
    expect(dev.getAttribute('role')).toBe('row');
    expect(dev.getAttribute('aria-level')).toBe('1');
    expect(dev.getAttribute('aria-setsize')).toBe('2');
    expect(dev.getAttribute('aria-posinset')).toBe('1');
    expect(dev.getAttribute('aria-expanded')).toBe('true');

    const frontend = gridRow('Frontend');
    expect(frontend.getAttribute('aria-level')).toBe('2');
    expect(frontend.getAttribute('aria-setsize')).toBe('2');
    expect(frontend.getAttribute('aria-posinset')).toBe('1');
    expect(frontend.hasAttribute('aria-expanded')).toBe(false);
    expect(gridRow('Operations').getAttribute('aria-posinset')).toBe('2');
  });

  it('renders only visible rows with an indent and a named expand button', () => {
    render(<Tree label="Budget" columns={TABLE_COLUMNS} items={TABLE_NODES} />);

    expect(screen.queryByText('Frontend')).toBeNull();
    const dev = gridRow('Development');
    const first = within(dev).getAllByRole('gridcell')[0]!;
    expect(first.querySelector('.fkc-tree__indent')).toBeTruthy();
    expect(within(dev).getByRole('button', { name: 'Expand row' })).toBeTruthy();

    fireEvent.click(within(dev).getByRole('button', { name: 'Expand row' }));
    expect(dev.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Frontend')).toBeTruthy();
    expect(within(dev).getByRole('button', { name: 'Collapse row' })).toBeTruthy();
    expect(gridRow('Frontend').querySelector('.fkc-tree__gap')).toBeTruthy();
  });

  it('defaults the accessible name to treeTable.label and accepts the provider override', () => {
    const { unmount } = render(<Tree columns={TABLE_COLUMNS} items={TABLE_NODES} />);
    expect(screen.getByRole('treegrid').getAttribute('aria-label')).toBe('Tree table');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'treeTable.label': 'From provider' }}>
        <Tree columns={TABLE_COLUMNS} items={TABLE_NODES} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('treegrid').getAttribute('aria-label')).toBe('From provider');
  });

  it('keeps a single gridcell in the tab order and moves with the arrow keys', () => {
    render(
      <Tree
        label="Budget"
        columns={TABLE_COLUMNS}
        items={TABLE_NODES}
        defaultExpanded={['dev']}
      />
    );
    const tabbable = document.querySelectorAll('[role="gridcell"][tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toBe(gridCell('Development'));

    fireEvent.keyDown(gridCell('Development'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(gridCell('Frontend'));

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(gridCell('Backend'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(gridCell('Frontend'));
  });

  it('ArrowRight expands then enters the cells and ArrowLeft collapses or leaves the row', () => {
    render(
      <Tree
        label="Budget"
        columns={TABLE_COLUMNS}
        items={TABLE_NODES}
        defaultExpanded={['dev']}
      />
    );

    fireEvent.keyDown(gridCell('Frontend'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(gridCell('Development'));

    fireEvent.keyDown(gridCell('Development', 'cost'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(gridCell('Development'));

    fireEvent.keyDown(gridCell('Development'), { key: 'ArrowLeft' });
    expect(gridRow('Development').getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Frontend')).toBeNull();

    fireEvent.keyDown(gridCell('Development'), { key: 'ArrowRight' });
    expect(gridRow('Development').getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(gridCell('Development'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(gridCell('Development', 'cost'));
  });

  it('mirrors the expand and collapse arrows under dir=rtl and handles Home and End', () => {
    render(
      <div dir="rtl">
        <Tree
          label="Budget"
          columns={TABLE_COLUMNS}
          items={TABLE_NODES}
          defaultExpanded={['dev']}
        />
      </div>
    );

    fireEvent.keyDown(gridCell('Development'), { key: 'ArrowRight' });
    expect(gridRow('Development').getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(gridCell('Development'), { key: 'ArrowLeft' });
    expect(gridRow('Development').getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(gridCell('Frontend'), { key: 'End' });
    expect(document.activeElement).toBe(gridCell('Operations'));
    fireEvent.keyDown(gridCell('Operations'), { key: 'Home' });
    expect(document.activeElement).toBe(gridCell('Development'));
  });

  it('selects a row with Enter or Space and exposes a shape marker plus hidden text', () => {
    const onSelect = vi.fn();
    render(
      <Tree
        label="Budget"
        columns={TABLE_COLUMNS}
        items={TABLE_NODES}
        onSelect={onSelect}
      />
    );

    fireEvent.keyDown(gridCell('Operations'), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('ops');
    const operations = gridRow('Operations');
    expect(operations.getAttribute('aria-selected')).toBe('true');
    expect(operations.querySelector('.fkc-tree__marker')).toBeTruthy();
    expect(within(operations).getByText('Selected')).toBeTruthy();

    fireEvent.keyDown(gridCell('Development'), { key: ' ' });
    expect(onSelect).toHaveBeenCalledWith('dev');
    expect(gridRow('Development').getAttribute('aria-selected')).toBe('true');
  });

  it('composes the FilterBar, keeps ancestors visible and reports the result count', () => {
    render(
      <Tree
        label="Budget"
        columns={TABLE_COLUMNS}
        items={TABLE_NODES}
        filterBar={<FilterBar fields={tableFields} />}
        filters={{
          search: '',
          filters: [{ field: 'name', operator: 'contains', value: 'Front' }]
        }}
      />
    );

    expect(screen.getByRole('group', { name: 'Fields' })).toBeTruthy();
    expect(screen.getByText('Development')).toBeTruthy();
    expect(screen.getByText('Frontend')).toBeTruthy();
    expect(screen.queryByText('Backend')).toBeNull();
    expect(screen.queryByText('Operations')).toBeNull();
    expect(gridRow('Development').getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('1 results')).toBeTruthy();
  });

  it('applies filters in tree mode, keeps ancestors and auto-expands them', () => {
    render(
      <Tree
        label="Files"
        items={[
          {
            id: 'alpha',
            label: 'Alpha',
            children: [
              { id: 'alpha-one', label: 'Alpha one' },
              { id: 'other', label: 'Other' }
            ]
          },
          { id: 'beta', label: 'Beta' }
        ]}
        filters={{ search: 'Alpha one', filters: [] }}
      />
    );

    expect(screen.getByText('Alpha')).toBeTruthy();
    expect(screen.getByText('Alpha one')).toBeTruthy();
    expect(screen.queryByText('Other')).toBeNull();
    expect(screen.queryByText('Beta')).toBeNull();
    const branch = screen.getByText('Alpha').closest('[role="treeitem"]');
    expect(branch?.getAttribute('aria-expanded')).toBe('true');
  });

  it('reports expanded and filter changes from the composed bar', () => {
    const onExpandedChange = vi.fn();
    const onFiltersChange = vi.fn();
    render(
      <Tree
        label="Budget"
        columns={TABLE_COLUMNS}
        items={TABLE_NODES}
        filterBar={
          <FilterBar
            fields={tableFields}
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
        onExpandedChange={onExpandedChange}
        onFiltersChange={onFiltersChange}
      />
    );

    fireEvent.keyDown(gridCell('Development'), { key: 'ArrowRight' });
    expect(onExpandedChange).toHaveBeenCalledWith(['dev']);

    fireEvent.click(screen.getByRole('button', { name: 'Frontend only' }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      search: '',
      filters: [{ field: 'name', operator: 'contains', value: 'Front' }]
    });
    expect(screen.getByText('Frontend')).toBeTruthy();
    expect(screen.queryByText('Operations')).toBeNull();
  });

  it('resets the active column to the first one when columns change (T1312)', () => {
    const { rerender } = render(
      <Tree label="Budget" columns={TABLE_COLUMNS} items={TABLE_NODES} />
    );
    fireEvent.keyDown(gridCell('Operations'), { key: 'ArrowRight' });
    expect(gridCell('Operations', 'cost').getAttribute('tabindex')).toBe('0');

    rerender(
      <Tree
        label="Budget"
        columns={[
          { id: 'label', header: 'Label' },
          { id: 'cost', header: 'Cost', align: 'end' }
        ]}
        items={TABLE_NODES}
      />
    );
    expect(gridCell('Operations', 'label').getAttribute('tabindex')).toBe('0');
    expect(gridCell('Operations', 'cost').getAttribute('tabindex')).toBe('-1');
  });

  it('collapsing the branch that holds focus moves to the nearest visible ancestor (T1312)', () => {
    const nodes: TreeNode[] = [
      { id: 'ops', label: 'Operations', cells: { name: 'Operations', cost: '30' } },
      {
        id: 'dev',
        label: 'Development',
        cells: { name: 'Development', cost: '120' },
        children: [
          {
            id: 'team',
            label: 'Team',
            cells: { name: 'Team', cost: '90' },
            children: [{ id: 'qa', label: 'QA', cells: { name: 'QA', cost: '20' } }]
          }
        ]
      }
    ];
    const { rerender } = render(
      <Tree
        label="Budget"
        columns={TABLE_COLUMNS}
        items={nodes}
        defaultExpanded={['dev', 'team']}
      />
    );

    gridCell('QA').focus();
    expect(document.activeElement).toBe(gridCell('QA'));

    rerender(
      <Tree label="Budget" columns={TABLE_COLUMNS} items={nodes} expanded={[]} />
    );
    expect(screen.queryByText('QA')).toBeNull();
    expect(document.activeElement).toBe(gridCell('Development'));
  });
});

describe('Tree — customization contract', () => {
  it('applies size from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Tree: { size: 'sm' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Tree label="Files" items={NODES} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('tree').getAttribute('data-fkc-size')).toBe('sm');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Tree label="Files" items={NODES} size="md" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('tree').getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts classNames.item and styles.item on every tree item', () => {
    const { container } = render(
      <Tree
        label="Files"
        items={NODES}
        classNames={{ item: 'item-class' }}
        styles={{ item: { opacity: 0.5 } }}
      />
    );
    const items = container.querySelectorAll<HTMLElement>('.fkc-tree__item');
    expect(items.length).toBeGreaterThan(0);
    items.forEach((element) => {
      expect(element.className).toBe('fkc-tree__item item-class');
      expect(element.style.opacity).toBe('0.5');
    });
  });

  it('unstyled removes the fkc-tree classes but keeps data attributes and ARIA', () => {
    const { container } = render(
      <Tree unstyled className="app-tree" label="Files" items={NODES} />
    );
    const tree = screen.getByRole('tree') as HTMLElement;
    expect(tree.className).toBe('app-tree');
    expect(tree.getAttribute('data-fkc-size')).toBe('md');
    expect(container.querySelector('.fkc-tree')).toBeNull();
    expect(container.querySelector('.fkc-tree__item')).toBeNull();
    expect(container.querySelector('.fkc-tree__row')).toBeNull();
  });

  it('puts style on the root and color/background on the component tokens', () => {
    const { container } = render(
      <Tree
        label="Files"
        items={NODES}
        style={{ marginTop: 4 }}
        color="--brand-ink"
        background="#0b5fff"
      />
    );
    const tree = container.querySelector('.fkc-tree') as HTMLElement;
    expect(tree.style.marginTop).toBe('4px');
    expect(tree.style.getPropertyValue('--fkc-tree-fg')).toBe('var(--brand-ink)');
    expect(tree.style.getPropertyValue('--fkc-tree-bg')).toBe('#0b5fff');
  });
});
