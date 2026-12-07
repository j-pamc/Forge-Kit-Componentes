/** KB1 — the configurable actions of each component run through the shortcut engine. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  Command,
  DatePicker,
  ForgeKCProvider,
  RichTextEditor,
  Scheduler,
  Tree,
  type DataTableColumn,
  type TreeNode
} from '../src';
import { DataTableEngine } from '../src/DataTableEngine';
import { Gantt, Kanban } from '../src/entries/planning';

afterEach(cleanup);

type Person = { id: string; name: string; age: number };
const people: Person[] = [
  { id: 'a', name: 'Ada', age: 36 },
  { id: 'b', name: 'Alan', age: 41 }
];
const columns: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name },
  { id: 'age', header: 'Age', cell: (row) => row.age }
];

const provider = (config?: Record<string, unknown>) =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <ForgeKCProvider config={config}>{children}</ForgeKCProvider>;
  };

describe('component actions through the shortcut engine', () => {
  it('DataTable remaps export, focuses search and toggles density', () => {
    const onExport = vi.fn();
    const Wrapper = provider({
      shortcuts: {
        overrides: { 'DataTable.export': ['Mod+Shift+X'] }
      }
    });
    const { container } = render(
      <Wrapper>
        <DataTableEngine
          columns={columns}
          rows={people}
          getRowId={(row) => row.id}
          selection="multiple"
          onExport={onExport}
        />
      </Wrapper>
    );
    const root = container.querySelector('.fkc-data-table') as HTMLElement;
    const cell = container.querySelector('tbody td') as HTMLElement;
    expect(root.getAttribute('data-fkc-density')).toBe('comfortable');

    fireEvent.keyDown(cell, { key: 'e', ctrlKey: true, shiftKey: true });
    expect(onExport).not.toHaveBeenCalled();
    fireEvent.keyDown(cell, { key: 'x', ctrlKey: true, shiftKey: true });
    expect(onExport).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(cell, { key: 'f', ctrlKey: true, shiftKey: true });
    expect(document.activeElement?.getAttribute('type')).toBe('search');
    fireEvent.keyDown(cell, { key: 'd', ctrlKey: true, shiftKey: true });
    expect(root.getAttribute('data-fkc-density')).toBe('compact');
  });

  it('Kanban moves the focused card and adds to its column', () => {
    const onMove = vi.fn();
    const onCardAdd = vi.fn();
    const Wrapper = provider();
    render(
      <Wrapper>
        <Kanban
          label="Board"
          columns={[
            { id: 'todo', title: 'To do' },
            { id: 'done', title: 'Done' }
          ]}
          cards={[{ id: 'a', columnId: 'todo', title: 'Write spec' }]}
          onMove={onMove}
          onCardAdd={onCardAdd}
        />
      </Wrapper>
    );
    const card = screen.getByText('Write spec').closest('li') as HTMLElement;
    card.focus();
    fireEvent.keyDown(card, { key: 'ArrowRight', ctrlKey: true, shiftKey: true });
    expect(onMove).toHaveBeenCalledWith({
      cardId: 'a',
      fromColumnId: 'todo',
      toColumnId: 'done',
      index: 0
    });
    // The move re-renders the card, so target the current element.
    fireEvent.keyDown(screen.getByText('Write spec').closest('li') as HTMLElement, {
      key: 'n',
      ctrlKey: true,
      altKey: true
    });
    expect(onCardAdd).toHaveBeenCalledWith('done');
  });

  it('Scheduler navigates, returns to today and switches views', () => {
    const onDateChange = vi.fn();
    const onViewChange = vi.fn();
    const Wrapper = provider();
    const { container } = render(
      <Wrapper>
        <Scheduler
          label="Team"
          defaultDate="2026-11-12"
          events={[]}
          dayStartHour={9}
          dayEndHour={10}
          onDateChange={onDateChange}
          onViewChange={onViewChange}
        />
      </Wrapper>
    );
    const root = container.querySelector('.fkc-scheduler') as HTMLElement;
    fireEvent.keyDown(root, { key: 'ArrowDown', ctrlKey: true, shiftKey: true });
    expect(onDateChange).toHaveBeenLastCalledWith('2026-11-19');
    fireEvent.keyDown(root, { key: 'ArrowUp', ctrlKey: true, shiftKey: true });
    expect(onDateChange).toHaveBeenLastCalledWith('2026-11-12');
    fireEvent.keyDown(root, { key: 't', ctrlKey: true, shiftKey: true });
    expect(onDateChange).toHaveBeenCalledTimes(3);
    fireEvent.keyDown(root, { key: '1', ctrlKey: true, altKey: true });
    expect(onViewChange).toHaveBeenLastCalledWith('day');
    fireEvent.keyDown(root, { key: '3', ctrlKey: true, altKey: true });
    expect(onViewChange).toHaveBeenLastCalledWith('month');
  });

  it('Gantt recentres today and zooms between scales', () => {
    const onScaleChange = vi.fn();
    const Wrapper = provider();
    const { container } = render(
      <Wrapper>
        <Gantt
          tasks={[{ id: 't1', name: 'Task', start: '2026-11-10', end: '2026-11-12' }]}
          today="2026-11-11"
          onScaleChange={onScaleChange}
        />
      </Wrapper>
    );
    const root = container.querySelector('.fkc-gantt') as HTMLElement;
    fireEvent.keyDown(root, { key: '=', ctrlKey: true, altKey: true });
    expect(onScaleChange).toHaveBeenLastCalledWith('month');
    fireEvent.keyDown(root, { key: '-', ctrlKey: true, altKey: true });
    expect(onScaleChange).toHaveBeenLastCalledWith('week');
    fireEvent.keyDown(root, { key: 'g', ctrlKey: true, shiftKey: true });
    expect(screen.getByRole('button', { name: 'Today' })).toBeTruthy();
  });

  it('The DatePicker calendar jumps to today with its configurable action', () => {
    const Wrapper = provider();
    const { container } = render(
      <Wrapper>
        <DatePicker inline today="2026-03-10" defaultMonth="2026-11-01" />
      </Wrapper>
    );
    fireEvent.keyDown(container.querySelector('.fkc-calendar__today') as HTMLElement, {
      key: 'c',
      ctrlKey: true,
      shiftKey: true
    });
    expect(container.querySelector('.fkc-calendar__month')?.textContent).toBe('March 2026');
  });

  it('Tree expands and collapses every branch', () => {
    const nodes: TreeNode[] = [
      {
        id: 'src',
        label: 'src',
        children: [{ id: 'app', label: 'app.tsx' }]
      },
      { id: 'docs', label: 'docs', children: [{ id: 'guide', label: 'guide.md' }] }
    ];
    const Wrapper = provider();
    const { container } = render(
      <Wrapper>
        <Tree label="Files" nodes={nodes} />
      </Wrapper>
    );
    const root = container.querySelector('.fkc-tree') as HTMLElement;
    fireEvent.keyDown(root, { key: 'e', ctrlKey: true, altKey: true });
    expect(document.querySelectorAll('[role="treeitem"][aria-expanded="true"]')).toHaveLength(2);
    fireEvent.keyDown(root, { key: 'c', ctrlKey: true, altKey: true });
    expect(document.querySelectorAll('[role="treeitem"][aria-expanded="true"]')).toHaveLength(0);
  });

  it('RichTextEditor runs formatting, source and save through the engine', () => {
    const onSave = vi.fn();
    const Wrapper = provider();
    render(
      <Wrapper>
        <RichTextEditor label="Notes" defaultValue="<p>Hello</p>" onSave={onSave} />
      </Wrapper>
    );
    const field = screen.getByRole('textbox', { name: 'Notes' });
    fireEvent.keyDown(field, { key: 'b', ctrlKey: true });
    expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(field, { key: 's', ctrlKey: true });
    expect(onSave).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(field, { key: 's', ctrlKey: true, shiftKey: true });
    expect(screen.getByRole('textbox', { name: 'HTML source' })).toBeTruthy();
  });

  it('Command opens the palette with its remapped binding', () => {
    const Wrapper = provider({ shortcuts: { overrides: { 'Command.open': ['Mod+O'] } } });
    render(
      <Wrapper>
        <Command commands={[{ id: 'a', label: 'Action', onSelect: () => undefined }]} />
      </Wrapper>
    );
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(document.body, { key: 'o', ctrlKey: true });
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
