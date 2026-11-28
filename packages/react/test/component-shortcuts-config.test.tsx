/**
 * Configurable action shortcuts of DataTable, Kanban, FileExplorer, Sidebar and Toast:
 * default chord, per-instance remap or disable, and provider overrides.
 * ARIA navigation keys are fixed and covered by each component's own tests.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  DataTable,
  FileExplorer,
  ForgeKCProvider,
  Sidebar,
  ToastProvider,
  useToast,
  type ComponentShortcutsProp,
  type DataTableColumn,
  type FileExplorerItem
} from '../src';
import { Kanban } from '../src/entries/planning';

afterEach(cleanup);

type Person = { id: string; name: string };
const people: Person[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Alan' }
];
const columns: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name }
];

const items: FileExplorerItem[] = [
  { id: 'src', name: 'src', kind: 'folder', parentId: null },
  { id: 'readme', name: 'README.md', kind: 'file', parentId: null }
];

const navItems = [{ id: 'home', label: 'Home', href: '/home' }];

/** A provider whose overrides remap full ids for the whole application. */
const withOverrides = (overrides: Record<string, string | false>) =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    const chords: Record<string, false | string[]> = Object.fromEntries(
      Object.entries(overrides).map(([id, value]) => [id, value === false ? false : [value]])
    );
    return <ForgeKCProvider config={{ shortcuts: { overrides: chords } }}>{children}</ForgeKCProvider>;
  };
const withProvider = () =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <ForgeKCProvider>{children}</ForgeKCProvider>;
  };

const press = (element: Element, init: KeyboardEventInit) => fireEvent.keyDown(element, init);
const REMAPPED = { key: 'k', altKey: true };

describe('DataTable shortcuts', () => {
  const DEFAULT = { key: 'd', ctrlKey: true, shiftKey: true };
  const density = (container: HTMLElement) =>
    container.querySelector('.fkc-data-table')?.getAttribute('data-fkc-density');
  const table = (shortcuts?: ComponentShortcutsProp) => (
    <DataTable columns={columns} data={people} getRowId={(row) => row.id} shortcuts={shortcuts} />
  );
  const root = (container: HTMLElement) => container.querySelector('.fkc-data-table')!;

  it('toggles density with the default chord', () => {
    const { container } = render(<ForgeKCProvider>{table()}</ForgeKCProvider>);
    expect(density(container)).toBe('comfortable');
    press(root(container), DEFAULT);
    expect(density(container)).toBe('compact');
  });

  it('remaps toggleDensity with the instance shortcuts prop', () => {
    const { container } = render(<ForgeKCProvider>{table({ toggleDensity: 'Alt+K' })}</ForgeKCProvider>);
    press(root(container), DEFAULT);
    expect(density(container)).toBe('comfortable');
    press(root(container), REMAPPED);
    expect(density(container)).toBe('compact');
  });

  it('disables toggleDensity with false', () => {
    const { container } = render(<ForgeKCProvider>{table({ toggleDensity: false })}</ForgeKCProvider>);
    press(root(container), DEFAULT);
    press(root(container), REMAPPED);
    expect(density(container)).toBe('comfortable');
  });

  it('honours a provider override for DataTable.toggleDensity', () => {
    const Wrapper = withOverrides({ 'DataTable.toggleDensity': 'Alt+K' });
    const { container } = render(
      <Wrapper>{table()}</Wrapper>
    );
    press(root(container), DEFAULT);
    expect(density(container)).toBe('comfortable');
    press(root(container), REMAPPED);
    expect(density(container)).toBe('compact');
  });
});

describe('Kanban shortcuts', () => {
  const ADD = { key: 'n', ctrlKey: true, altKey: true };
  const MOVE_RIGHT = { key: 'ArrowRight', ctrlKey: true, shiftKey: true };
  const board = (onMove: () => void, onCardAdd: () => void, shortcuts?: ComponentShortcutsProp) => (
    <Kanban
      label="Board"
      columns={[
        { id: 'todo', title: 'To do' },
        { id: 'done', title: 'Done' }
      ]}
      cards={[{ id: 'a', columnId: 'todo', title: 'Write spec' }]}
      onMove={onMove}
      onCardAdd={onCardAdd}
      shortcuts={shortcuts}
    />
  );
  const card = () => screen.getByText('Write spec').closest('li') as HTMLElement;

  it('adds a card and moves it with the default chords', () => {
    const onMove = vi.fn();
    const onCardAdd = vi.fn();
    render(<ForgeKCProvider>{board(onMove, onCardAdd)}</ForgeKCProvider>);
    press(card(), ADD);
    expect(onCardAdd).toHaveBeenCalledWith('todo');
    press(card(), MOVE_RIGHT);
    expect(onMove).toHaveBeenCalledWith({ cardId: 'a', fromColumnId: 'todo', toColumnId: 'done', index: 0 });
  });

  it('remaps addCard with the instance shortcuts prop', () => {
    const onCardAdd = vi.fn();
    render(<ForgeKCProvider>{board(vi.fn(), onCardAdd, { addCard: 'Alt+K' })}</ForgeKCProvider>);
    press(card(), ADD);
    expect(onCardAdd).not.toHaveBeenCalled();
    press(card(), REMAPPED);
    expect(onCardAdd).toHaveBeenCalledWith('todo');
  });

  it('disables moveCardRight with false', () => {
    const onMove = vi.fn();
    render(<ForgeKCProvider>{board(onMove, vi.fn(), { moveCardRight: false })}</ForgeKCProvider>);
    press(card(), MOVE_RIGHT);
    expect(onMove).not.toHaveBeenCalled();
  });

  it('honours a provider override for Kanban.addCard', () => {
    const onCardAdd = vi.fn();
    const Wrapper = withOverrides({ 'Kanban.addCard': 'Alt+K' });
    render(<Wrapper>{board(vi.fn(), onCardAdd)}</Wrapper>);
    press(card(), ADD);
    expect(onCardAdd).not.toHaveBeenCalled();
    press(card(), REMAPPED);
    expect(onCardAdd).toHaveBeenCalledWith('todo');
  });
});

describe('FileExplorer shortcuts', () => {
  const RENAME = { key: 'F2' };
  const DELETE = { key: 'Delete' };
  const explorer = (
    shortcuts?: ComponentShortcutsProp,
    handlers: { onRename?: () => void; onDelete?: () => void } = {}
  ) => (
    <FileExplorer items={items} currentId={null} shortcuts={shortcuts} onRename={handlers.onRename} onDelete={handlers.onDelete} />
  );
  const row = (container: HTMLElement) => container.querySelector('[data-fkc-item="readme"]') as HTMLElement;

  it('renames with the default F2 key', () => {
    const onRename = vi.fn();
    const { container } = render(<ForgeKCProvider>{explorer(undefined, { onRename })}</ForgeKCProvider>);
    press(row(container), RENAME);
    expect(screen.getByRole('textbox', { name: 'README.md' })).toBeTruthy();
  });

  it('remaps rename and disables delete with the instance shortcuts prop', () => {
    const onDelete = vi.fn();
    const { container } = render(
      <ForgeKCProvider>
        {explorer({ rename: 'Alt+K', delete: false }, { onRename: vi.fn(), onDelete })}
      </ForgeKCProvider>
    );
    press(row(container), RENAME);
    expect(screen.queryByRole('textbox', { name: 'README.md' })).toBeNull();
    press(row(container), REMAPPED);
    expect(screen.getByRole('textbox', { name: 'README.md' })).toBeTruthy();
    press(row(container), DELETE);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('asks before deleting with the default Delete key', () => {
    const { container } = render(<ForgeKCProvider>{explorer(undefined, { onDelete: vi.fn() })}</ForgeKCProvider>);
    press(row(container), DELETE);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('leaves Delete and F2 alone outside the explorer', () => {
    render(
      <ForgeKCProvider>
        <input aria-label="Outside" />
        {explorer(undefined, { onRename: vi.fn(), onDelete: vi.fn() })}
      </ForgeKCProvider>
    );
    const outside = screen.getByRole('textbox', { name: 'Outside' });
    outside.focus();
    expect(fireEvent.keyDown(outside, DELETE)).toBe(true);
    expect(fireEvent.keyDown(outside, RENAME)).toBe(true);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'README.md' })).toBeNull();
  });

  it('honours a provider override for FileExplorer.rename', () => {
    const Wrapper = withOverrides({ 'FileExplorer.rename': 'Alt+K' });
    const { container } = render(<Wrapper>{explorer(undefined, { onRename: vi.fn() })}</Wrapper>);
    press(row(container), RENAME);
    expect(screen.queryByRole('textbox', { name: 'README.md' })).toBeNull();
    press(row(container), REMAPPED);
    expect(screen.getByRole('textbox', { name: 'README.md' })).toBeTruthy();
  });
});

describe('Sidebar shortcuts', () => {
  const TOGGLE = { key: '\\', ctrlKey: true };
  const collapsed = (container: HTMLElement) => container.querySelector('[data-fkc-collapsed]') !== null;
  const sidebar = (shortcuts?: ComponentShortcutsProp) => (
    <Sidebar items={navItems} navLabel="Nav" shortcuts={shortcuts} />
  );

  it('toggles collapse with the default Mod+\\ chord', () => {
    const { container } = render(<ForgeKCProvider>{sidebar()}</ForgeKCProvider>);
    expect(collapsed(container)).toBe(false);
    fireEvent.keyDown(window, TOGGLE);
    expect(collapsed(container)).toBe(true);
  });

  it('remaps toggle with the instance shortcuts prop', () => {
    const { container } = render(<ForgeKCProvider>{sidebar({ toggle: 'Alt+K' })}</ForgeKCProvider>);
    fireEvent.keyDown(window, TOGGLE);
    expect(collapsed(container)).toBe(false);
    fireEvent.keyDown(window, REMAPPED);
    expect(collapsed(container)).toBe(true);
  });

  it('disables toggle with false', () => {
    const { container } = render(<ForgeKCProvider>{sidebar({ toggle: false })}</ForgeKCProvider>);
    fireEvent.keyDown(window, TOGGLE);
    fireEvent.keyDown(window, REMAPPED);
    expect(collapsed(container)).toBe(false);
  });

  it('honours a provider override for Sidebar.toggle', () => {
    const Wrapper = withOverrides({ 'Sidebar.toggle': 'Alt+K' });
    const { container } = render(<Wrapper>{sidebar()}</Wrapper>);
    fireEvent.keyDown(window, TOGGLE);
    expect(collapsed(container)).toBe(false);
    fireEvent.keyDown(window, REMAPPED);
    expect(collapsed(container)).toBe(true);
  });
});

describe('Toast shortcuts', () => {
  const FOCUS = { key: 'F8' };
  const inRegion = () =>
    document.activeElement instanceof HTMLElement && Boolean(document.activeElement.closest('[role="region"]'));

  function Trigger() {
    const toast = useToast();
    return (
      <button type="button" onClick={() => toast.success('Saved')}>
        Show
      </button>
    );
  }
  const app = (shortcuts?: ComponentShortcutsProp) => (
    <ToastProvider shortcuts={shortcuts}>
      <Trigger />
    </ToastProvider>
  );
  const show = () => fireEvent.click(screen.getByRole('button', { name: 'Show' }));

  it('focuses the region with the default F8 key', () => {
    render(<ForgeKCProvider>{app()}</ForgeKCProvider>);
    show();
    fireEvent.keyDown(document.body, FOCUS);
    expect(inRegion()).toBe(true);
  });

  it('remaps focus with the instance shortcuts prop', () => {
    render(<ForgeKCProvider>{app({ focus: 'Alt+K' })}</ForgeKCProvider>);
    show();
    fireEvent.keyDown(document.body, FOCUS);
    expect(inRegion()).toBe(false);
    fireEvent.keyDown(document.body, REMAPPED);
    expect(inRegion()).toBe(true);
  });

  it('disables focus with false', () => {
    render(<ForgeKCProvider>{app({ focus: false })}</ForgeKCProvider>);
    show();
    fireEvent.keyDown(document.body, FOCUS);
    fireEvent.keyDown(document.body, REMAPPED);
    expect(inRegion()).toBe(false);
  });

  it('honours a provider override for Toast.focus', () => {
    const Wrapper = withOverrides({ 'Toast.focus': 'Alt+K' });
    render(<Wrapper>{app()}</Wrapper>);
    show();
    fireEvent.keyDown(document.body, FOCUS);
    expect(inRegion()).toBe(false);
    fireEvent.keyDown(document.body, REMAPPED);
    expect(inRegion()).toBe(true);
  });
});
