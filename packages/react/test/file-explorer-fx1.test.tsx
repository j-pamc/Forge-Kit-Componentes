/**
 * FX1 / T1314 — FileExplorer: shared tree model, controlled state and improvements.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { FileExplorer, type FileExplorerItem } from '../src';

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
  { id: 'photo', name: 'photo.png', kind: 'file', parentId: null, size: 2048, modified: '2026-11-09' },
  { id: 'app', name: 'app.tsx', kind: 'file', parentId: 'src', size: 3400, modified: '2026-11-11' }
];

const listbox = () => screen.getByRole('listbox');
const rows = () => within(listbox()).getAllByRole('option');
const row = (name: string) => {
  const match = rows().find((entry) => entry.textContent?.includes(name));
  if (!match) throw new Error(`row ${name} not found`);
  return match;
};
const selectedRows = () => rows().filter((entry) => entry.getAttribute('aria-selected') === 'true');
const rowName = (entry: HTMLElement) => entry.querySelector('.fkc-file-explorer__label')?.textContent;

describe('T1314 — controlled state', () => {
  it('does not write internal selection state when selectedId is controlled', () => {
    const onSelect = vi.fn();
    render(
      <FileExplorer items={ITEMS} selected="readme" onSelect={onSelect} />
    );

    fireEvent.click(row('src'));

    expect(onSelect).toHaveBeenCalledWith('src');
    expect(selectedRows().map(rowName)).toEqual(['README.md']);
  });

  it('does not write internal path state when currentId is controlled', () => {
    const onNavigate = vi.fn();
    render(<FileExplorer items={ITEMS} currentId={null} onNavigate={onNavigate} />);

    fireEvent.doubleClick(within(screen.getByRole('tree', { name: 'Folders' })).getByRole('treeitem', { name: 'src' }));

    expect(onNavigate).toHaveBeenCalledWith('src');
    expect(rows().some((entry) => entry.textContent?.includes('app.tsx'))).toBe(false);
  });

  it('does not preselect the first row; it is only the focus target', () => {
    render(<FileExplorer items={ITEMS} />);
    expect(selectedRows()).toHaveLength(0);
    expect(row('docs').getAttribute('data-fkc-active')).toBe('');
  });
});

describe('T1314 — opening and renaming', () => {
  it('a click on a folder in the tree opens it, and the root node goes back to the top', () => {
    const onNavigate = vi.fn();
    render(<FileExplorer items={ITEMS} onNavigate={onNavigate} />);
    const tree = screen.getByRole('tree', { name: 'Folders' });
    const folder = within(tree).getByRole('treeitem', { name: 'src' });

    fireEvent.click(folder);
    expect(onNavigate).toHaveBeenLastCalledWith('src');

    fireEvent.click(within(tree).getByRole('treeitem', { name: /^All files/ }));
    expect(onNavigate).toHaveBeenLastCalledWith(null);
  });

  it('the tree starts at an All files node with the folders under it', () => {
    render(<FileExplorer items={ITEMS} />);
    const tree = screen.getByRole('tree', { name: 'Folders' });
    const root = within(tree).getByRole('treeitem', { name: /^All files/ });
    expect(root.getAttribute('aria-selected')).toBe('true');
    expect(within(tree).getByRole('treeitem', { name: 'src' })).toBeTruthy();
  });

  it('single click in the contents selects, double click opens', () => {
    const onNavigate = vi.fn();
    const onOpen = vi.fn();
    render(<FileExplorer items={ITEMS} currentId={null} onNavigate={onNavigate} onOpen={onOpen} />);

    fireEvent.click(row('docs'));
    expect(onNavigate).not.toHaveBeenCalled();
    expect(selectedRows()).toHaveLength(1);

    fireEvent.doubleClick(row('docs'));
    expect(onNavigate).toHaveBeenCalledWith('docs');

    fireEvent.doubleClick(row('README.md'));
    expect(onOpen).toHaveBeenCalledWith('readme');
  });

  it('starts rename through the InplaceEdit ref, without a class selector', () => {
    const source = readFileSync(
      path.join(__dirname, '..', 'src', 'FileExplorer.tsx'),
      'utf8'
    );
    expect(source).not.toContain('.fkc-inplace-edit__display');

    const onRename = vi.fn();
    render(<FileExplorer items={ITEMS} onRename={onRename} />);
    const target = row('README.md');
    target.focus();
    fireEvent.keyDown(target, { key: 'F2' });

    const input = screen.getByRole('textbox', { name: 'README.md' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'README.txt' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onRename).toHaveBeenCalledWith('readme', 'README.txt');
  });
});

describe('FX1 — improvements', () => {
  it('navigates from a breadcrumb segment', () => {
    const onNavigate = vi.fn();
    render(<FileExplorer items={ITEMS} defaultCurrentId="src" onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole('button', { name: /^All files/ }));
    expect(onNavigate).toHaveBeenCalledWith(null);
  });

  it('toggles between list and grid views', () => {
    render(<FileExplorer items={ITEMS} />);
    expect(listbox().getAttribute('data-fkc-view')).toBe('list');

    const grid = screen.getByRole('button', { name: 'Grid view' });
    fireEvent.click(grid);
    expect(grid.getAttribute('aria-pressed')).toBe('true');
    expect(listbox().getAttribute('data-fkc-view')).toBe('grid');
  });

  it('sorts by name, date and size from the toolbar', () => {
    render(<FileExplorer items={ITEMS} />);
    const sort = screen.getByLabelText('Sort by') as HTMLSelectElement;

    fireEvent.change(sort, { target: { value: 'size' } });
    expect(rows().map(rowName)).toEqual(['docs', 'src', 'README.md', 'photo.png']);
    expect(sort.value).toBe('size');

    fireEvent.change(sort, { target: { value: 'modified' } });
    expect(rows().map(rowName)).toEqual(['docs', 'src', 'photo.png', 'README.md']);
  });

  it('renders file type icons for files and folders', () => {
    render(<FileExplorer items={ITEMS} />);
    expect(row('src').querySelector('.fkc-file-explorer__kind svg')).toBeTruthy();
    expect(row('photo.png').getAttribute('data-fkc-file-type')).toBe('image');
    expect(row('README.md').getAttribute('data-fkc-file-type')).toBe('file');
  });

  it('multi-selects with Ctrl and Shift', () => {
    const onSelectionChange = vi.fn();
    render(<FileExplorer items={ITEMS} onSelectionChange={onSelectionChange} />);

    fireEvent.click(row('docs'));
    fireEvent.click(row('photo.png'), { ctrlKey: true });
    expect(selectedRows()).toHaveLength(2);

    fireEvent.click(row('src'), { shiftKey: true });
    expect(selectedRows().map(rowName)).toEqual(['docs', 'src', 'photo.png']);
    expect(onSelectionChange).toHaveBeenLastCalledWith(['docs', 'src', 'photo']);
  });

  it('opens a context menu with rename, delete and new folder', () => {
    const onRename = vi.fn();
    const onNewFolder = vi.fn();
    render(
      <FileExplorer items={ITEMS} onRename={onRename} onNewFolder={onNewFolder} />
    );

    fireEvent.contextMenu(row('README.md'));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Rename' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'Delete' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'New folder' })).toBeTruthy();

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Rename' }));
    expect(screen.getByRole('textbox', { name: 'README.md' })).toBeTruthy();
  });

  it('moves a dragged file into a folder', () => {
    const onMove = vi.fn();
    render(<FileExplorer items={ITEMS} onMove={onMove} />);

    const dataTransfer = {
      setData: vi.fn(),
      getData: vi.fn(() => 'readme')
    };
    fireEvent.dragStart(row('README.md'), { dataTransfer });
    fireEvent.dragOver(row('src'), { dataTransfer });
    fireEvent.drop(row('src'), { dataTransfer });

    expect(onMove).toHaveBeenCalledWith('readme', 'src');
  });

  it('shows the empty state for a folder without children', () => {
    render(
      <FileExplorer
        items={[...ITEMS, { id: 'empty', name: 'empty', kind: 'folder', parentId: null }]}
        defaultCurrentId="empty"
      />
    );
    expect(screen.getByText('This folder is empty')).toBeTruthy();
  });

  it('navigates from a nested breadcrumb segment', () => {
    const onNavigate = vi.fn();
    const items = [...ITEMS, { id: 'nested', name: 'nested', kind: 'folder' as const, parentId: 'src' }];
    render(<FileExplorer items={items} defaultCurrentId="nested" onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole('button', { name: 'src' }));
    expect(onNavigate).toHaveBeenCalledWith('src');
  });

  it('respects controlled view and sort props', () => {
    render(<FileExplorer items={ITEMS} view="grid" sortBy="size" sortDirection="desc" />);
    expect(listbox().getAttribute('data-fkc-view')).toBe('grid');
    expect((screen.getByLabelText('Sort by') as HTMLSelectElement).value).toBe('size');
    expect(rows().map(rowName)).toEqual(['docs', 'src', 'photo.png', 'README.md']);

    fireEvent.click(screen.getByRole('button', { name: 'Grid view' }));
    expect(listbox().getAttribute('data-fkc-view')).toBe('grid');
  });

  it('toggles the sort direction from a column header', () => {
    const onSortDirectionChange = vi.fn();
    render(
      <FileExplorer items={ITEMS} onSortChange={vi.fn()} onSortDirectionChange={onSortDirectionChange} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(rows().map(rowName)).toEqual(['src', 'docs', 'README.md', 'photo.png']);
    expect(onSortDirectionChange).toHaveBeenCalledWith('desc');
  });

  it('deletes and creates folders from the context menu', () => {
    const onDelete = vi.fn();
    const onNewFolder = vi.fn();
    render(<FileExplorer items={ITEMS} onDelete={onDelete} onNewFolder={onNewFolder} />);

    fireEvent.contextMenu(row('README.md'));
    const menu = screen.getByRole('menu');
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledWith('readme');

    fireEvent.contextMenu(listbox());
    fireEvent.click(screen.getByRole('menuitem', { name: 'New folder' }));
    expect(onNewFolder).toHaveBeenCalledWith(null);
  });

  it('reads the dragged id from dataTransfer when the drag started outside', () => {
    const onMove = vi.fn();
    render(<FileExplorer items={ITEMS} onMove={onMove} />);
    const dataTransfer = { setData: vi.fn(), getData: vi.fn(() => 'readme') };

    fireEvent.dragOver(row('docs'), { dataTransfer });
    fireEvent.drop(row('docs'), { dataTransfer });
    expect(onMove).toHaveBeenCalledWith('readme', 'docs');
  });

  it('accepts a file dropped on a folder in the tree', () => {
    const onMove = vi.fn();
    render(<FileExplorer items={ITEMS} onMove={onMove} />);
    const dataTransfer = { setData: vi.fn(), getData: vi.fn(() => 'readme') };
    const tree = screen.getByRole('tree', { name: 'Folders' });

    fireEvent.dragStart(row('README.md'), { dataTransfer });
    fireEvent.dragOver(within(tree).getByRole('treeitem', { name: 'src' }), { dataTransfer });
    fireEvent.drop(within(tree).getByRole('treeitem', { name: 'src' }), { dataTransfer });
    expect(onMove).toHaveBeenCalledWith('readme', 'src');
  });

  it('ignores a drop whose id does not exist', () => {
    const onMove = vi.fn();
    render(<FileExplorer items={ITEMS} onMove={onMove} />);
    const dataTransfer = { setData: vi.fn(), getData: vi.fn(() => 'ghost') };

    fireEvent.dragOver(row('docs'), { dataTransfer });
    fireEvent.drop(row('docs'), { dataTransfer });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('refuses to move a folder inside itself', () => {
    const onMove = vi.fn();
    const items = [...ITEMS, { id: 'nested', name: 'nested', kind: 'folder' as const, parentId: 'src' }];
    render(<FileExplorer items={items} defaultCurrentId="src" onMove={onMove} />);
    const dataTransfer = { setData: vi.fn(), getData: vi.fn(() => 'src') };

    fireEvent.dragOver(row('nested'), { dataTransfer });
    fireEvent.drop(row('nested'), { dataTransfer });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('does not emit a move when the target is already the parent', () => {
    const onMove = vi.fn();
    render(<FileExplorer items={ITEMS} defaultCurrentId="src" onMove={onMove} />);
    const dataTransfer = { setData: vi.fn(), getData: vi.fn(() => 'app') };
    const tree = screen.getByRole('tree', { name: 'Folders' });

    fireEvent.dragOver(within(tree).getByRole('treeitem', { name: 'src' }), { dataTransfer });
    fireEvent.drop(within(tree).getByRole('treeitem', { name: 'src' }), { dataTransfer });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('moves an item from the context menu without dragging', () => {
    const onMove = vi.fn();
    render(<FileExplorer items={ITEMS} onMove={onMove} />);

    fireEvent.contextMenu(row('README.md'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Move to' }));

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('combobox', { name: 'Move to' }));
    const listbox = screen.getByRole('listbox', { name: 'Move to' });
    fireEvent.click(within(listbox).getByRole('option', { name: 'docs' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Move' }));

    expect(onMove).toHaveBeenCalledWith('readme', 'docs');
  });

  it('returns focus to the contents list after deleting a row', () => {
    render(<FileExplorer items={ITEMS} onDelete={vi.fn()} />);

    fireEvent.contextMenu(row('README.md'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    return new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        expect(document.activeElement).toBe(
          screen.getByRole('listbox', { name: 'Folder contents' })
        );
        resolve();
      });
    });
  });

  it('keeps the Tree APG keyboard behaviour in the folder pane', () => {
    render(<FileExplorer items={ITEMS} />);
    const tree = screen.getByRole('tree', { name: 'Folders' });
    const first = within(tree).getAllByRole('treeitem')[0]!;
    first.focus();

    fireEvent.keyDown(first, { key: 'ArrowDown' });
    const second = within(tree).getAllByRole('treeitem')[1]!;
    expect(second.getAttribute('tabindex')).toBe('0');

    fireEvent.keyDown(second, { key: 'd' });
    expect(within(tree).getByRole('treeitem', { name: 'docs' }).getAttribute('tabindex')).toBe('0');
  });

  it('applies the canonical selected prop and reports onSelect', () => {
    const onSelect = vi.fn();
    render(<FileExplorer items={ITEMS} selected="readme" onSelect={onSelect} />);

    expect(selectedRows().map(rowName)).toEqual(['README.md']);
    fireEvent.click(row('src'));
    expect(onSelect).toHaveBeenCalledWith('src');
    expect(selectedRows().map(rowName)).toEqual(['README.md']);
  });
});
