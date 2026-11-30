/**
 * Spec tests — FileExplorer (spec/components/FileExplorer.md; contract: src/FileExplorer/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { FileExplorer, ForgeKCProvider, type FileExplorerItem } from '../src';

afterEach(cleanup);

const ITEMS: FileExplorerItem[] = [
  { id: 'src', name: 'src', kind: 'folder', parentId: null },
  { id: 'docs', name: 'docs', kind: 'folder', parentId: null },
  {
    id: 'readme',
    name: 'README.md',
    kind: 'file',
    parentId: null,
    size: 1200,
    modified: '2026-11-10'
  },
  { id: 'app', name: 'app.tsx', kind: 'file', parentId: 'src', size: 3400, modified: '2026-11-11' },
  { id: 'util', name: 'util.ts', kind: 'file', parentId: 'src', size: 512, modified: '2026-11-12' }
];

const listbox = () => screen.getByRole('listbox');

const options = () => within(listbox()).getAllByRole('option');

const option = (name: string) => {
  const match = options().find((row) => row.textContent?.includes(name));
  if (!match) throw new Error(`row ${name} not found`);
  return match;
};

const rowName = (row: HTMLElement) => row.querySelector('.fkc-file-explorer__name')?.textContent;

describe('FileExplorer — structure and labels', () => {
  it('renders the group, folder tree, breadcrumb and contents list without preselecting a row', () => {
    render(<FileExplorer items={ITEMS} label="Project files" />);

    const group = screen.getByRole('group', { name: 'Project files' });
    expect(group.className).toContain('fkc-file-explorer');
    expect(within(group).getByRole('tree', { name: 'Folders' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Path' }).textContent).toContain('All files');
    expect(screen.getByRole('listbox', { name: 'Folder contents' })).toBeTruthy();
    expect(group.textContent).toContain('Name');
    expect(group.textContent).toContain('Size');
    expect(group.textContent).toContain('Modified');

    expect(options()).toHaveLength(3);
    expect(options().filter((row) => row.getAttribute('aria-selected') === 'true')).toHaveLength(0);
    expect(option('docs').getAttribute('data-fkc-active')).toBe('');
  });

  it('uses the registry label when label is absent', () => {
    render(<FileExplorer items={ITEMS} />);
    expect(screen.getByRole('group', { name: 'Files' })).toBeTruthy();
  });
});

describe('FileExplorer — open, navigate and row actions', () => {
  it('Enter opens a folder with onNavigate and a file with onOpen', () => {
    const onNavigate = vi.fn();
    const onOpen = vi.fn();
    render(
      <FileExplorer
        items={ITEMS}
        currentId={null}
        onNavigate={onNavigate}
        onOpen={onOpen}
      />
    );

    fireEvent.click(option('src'));
    fireEvent.keyDown(listbox(), { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledWith('src');

    fireEvent.click(option('README.md'));
    fireEvent.keyDown(listbox(), { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledWith('readme');
  });

  it('double click opens folders and files', () => {
    const onNavigate = vi.fn();
    const onOpen = vi.fn();
    render(
      <FileExplorer
        items={ITEMS}
        currentId={null}
        onNavigate={onNavigate}
        onOpen={onOpen}
      />
    );

    fireEvent.doubleClick(option('docs'));
    expect(onNavigate).toHaveBeenCalledWith('docs');

    fireEvent.doubleClick(option('README.md'));
    expect(onOpen).toHaveBeenCalledWith('readme');
  });

  it('Backspace goes to the parent folder', () => {
    const onNavigate = vi.fn();
    render(
      <FileExplorer items={ITEMS} defaultCurrentId="src" onNavigate={onNavigate} />
    );
    fireEvent.keyDown(listbox(), { key: 'Backspace' });
    expect(onNavigate).toHaveBeenCalledWith(null);
  });

  it('F2 starts an inline edit and confirming calls onRename', () => {
    const onRename = vi.fn();
    render(
      <FileExplorer
        items={ITEMS}
        currentId={null}
        selectedId="readme"
        onRename={onRename}
      />
    );

    fireEvent.keyDown(listbox(), { key: 'F2' });
    const input = screen.getByRole('textbox', { name: 'README.md' }) as HTMLInputElement;
    expect(input.value).toBe('README.md');

    fireEvent.change(input, { target: { value: 'README.txt' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onRename).toHaveBeenCalledWith('readme', 'README.txt');
  });

  it('Delete confirms through AlertDialog before calling onDelete', () => {
    const onDelete = vi.fn();
    render(
      <FileExplorer
        items={ITEMS}
        currentId={null}
        selectedId="readme"
        onDelete={onDelete}
      />
    );

    fireEvent.keyDown(listbox(), { key: 'Delete' });
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain('Delete README.md?');
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledWith('readme');
  });
});

describe('FileExplorer — contents keyboard navigation', () => {
  it('ArrowDown/ArrowUp move the selection and Home/End jump', () => {
    const onSelect = vi.fn();
    render(<FileExplorer items={ITEMS} onSelect={onSelect} />);

    expect(option('docs').getAttribute('aria-selected')).toBe('false');

    fireEvent.click(option('docs'));
    fireEvent.keyDown(listbox(), { key: 'ArrowDown' });
    expect(onSelect).toHaveBeenLastCalledWith('src');
    expect(option('src').getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(listbox(), { key: 'ArrowUp' });
    expect(onSelect).toHaveBeenLastCalledWith('docs');

    fireEvent.keyDown(listbox(), { key: 'End' });
    expect(option('README.md').getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(listbox(), { key: 'Home' });
    expect(option('docs').getAttribute('aria-selected')).toBe('true');
  });

  it('the tree and the listbox are separate labelled tab stops', () => {
    render(<FileExplorer items={ITEMS} />);

    const tree = screen.getByRole('tree', { name: 'Folders' });
    const list = screen.getByRole('listbox', { name: 'Folder contents' });
    expect(tree).not.toBe(list);
    expect(list.getAttribute('tabindex')).toBe('0');

    const firstTreeItem = within(tree).getAllByRole('treeitem')[0]!;
    expect(firstTreeItem.getAttribute('tabindex')).toBe('0');
  });
});

describe('FileExplorer — sizes, dates and order', () => {
  it('sorts folders before files by name and shows the current folder contents', () => {
    render(<FileExplorer items={ITEMS} />);
    expect(options().map(rowName)).toEqual(['docs', 'src', 'README.md']);
  });

  it('formats sizes as B, KB and MB and shows modified dates as text', () => {
    const files: FileExplorerItem[] = [
      { id: 'b', name: 'b.txt', kind: 'file', parentId: null, size: 512, modified: '2026-01-02' },
      { id: 'kb', name: 'kb.txt', kind: 'file', parentId: null, size: 2048, modified: '2026-01-03' },
      {
        id: 'mb',
        name: 'mb.txt',
        kind: 'file',
        parentId: null,
        size: 3 * 1024 * 1024,
        modified: '2026-01-04'
      }
    ];
    render(<FileExplorer items={files} />);

    expect(screen.getByText('512 B')).toBeTruthy();
    expect(screen.getByText('2 KB')).toBeTruthy();
    expect(screen.getByText('3 MB')).toBeTruthy();
    expect(screen.getByText('2026-01-02')).toBeTruthy();
  });

  it('shows the empty message when the folder has no children', () => {
    render(
      <FileExplorer
        items={[...ITEMS, { id: 'empty', name: 'empty', kind: 'folder', parentId: null }]}
        defaultCurrentId="empty"
      />
    );
    expect(screen.getByText('This folder is empty')).toBeTruthy();
  });
});

describe('FileExplorer — preview and reflow', () => {
  it('shows the preview pane only for the selected file', () => {
    const { container } = render(
      <FileExplorer
        items={ITEMS}
        currentId={null}
        selectedId="readme"
        renderPreview={(item) => <span>{`Preview: ${item.name}`}</span>}
      />
    );
    const preview = screen.getByRole('region', { name: 'Preview' });
    expect(preview.textContent).toContain('Preview: README.md');
    expect(container.querySelector('.fkc-file-explorer__preview')).toBe(preview);

    cleanup();
    render(
      <FileExplorer
        items={ITEMS}
        currentId={null}
        selectedId="docs"
        renderPreview={(item) => <span>{item.name}</span>}
      />
    );
    expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull();
  });

  it('keeps the panes inside the container and stacks them when narrow', () => {
    const css = readFileSync(
      path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'file-explorer.css'),
      'utf8'
    );
    expect(css).toContain('max-inline-size: 100%');
    expect(css).toContain('min-inline-size: 0');
    expect(css).toContain('auto-fit');
    expect(css).toContain('minmax(min(100%');
  });
});

describe('FileExplorer — audit fixes', () => {
  it('F2 and Delete do nothing without onRename and onDelete (no editor or dialog that discards)', () => {
    render(<FileExplorer items={ITEMS} />);
    const row = option('README.md');
    row.focus();
    fireEvent.keyDown(listbox(), { key: 'F2' });
    fireEvent.keyDown(listbox(), { key: 'Delete' });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('css: long names wrap at word breaks and selection survives forced colors', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'file-explorer.css'), 'utf8');
    expect(css).toMatch(/\.fkc-file-explorer__name \{[^}]*overflow-wrap: break-word/);
    expect(css).toContain('@media (forced-colors: active)');
  });
});

describe('FileExplorer — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { FileExplorer: { label: 'From config' } } } }}>
        <FileExplorer items={ITEMS} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group', { name: 'From config' })).toBeTruthy();
  });

  it('classNames.row lands on the rows and style lands on the root', () => {
    const { container } = render(
      <FileExplorer items={ITEMS} classNames={{ row: 'my-row' }} style={{ marginTop: 4 }} />
    );
    const root = container.querySelector('.fkc-file-explorer') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
    expect(root.querySelector('.my-row')).toBeTruthy();
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    const { container } = render(<FileExplorer items={ITEMS} unstyled className="app-explorer" />);
    const root = container.querySelector('.app-explorer') as HTMLElement;
    expect(root.className.split(' ')).not.toContain('fkc-file-explorer');
    expect(root.getAttribute('data-fkc-view')).toBe('list');
    expect(root.getAttribute('role')).toBe('group');
  });
});

describe('FileExplorer — canonical prop names', () => {
  it('applies controlled selected, lets it win over selectedId and fires onSelect', () => {
    const onSelect = vi.fn();
    render(
      <FileExplorer
        items={ITEMS}
        selected={['readme', 'docs']}
        selectedId="src"
        onSelect={onSelect}
      />
    );

    expect(option('README.md').getAttribute('aria-selected')).toBe('true');
    expect(option('docs').getAttribute('aria-selected')).toBe('true');
    expect(option('src').getAttribute('aria-selected')).toBe('false');

    fireEvent.click(option('src'));
    expect(onSelect).toHaveBeenCalledWith('src');
    expect(option('README.md').getAttribute('aria-selected')).toBe('true');
  });
});
