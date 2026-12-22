/**
 * Spec tests — Kanban rules 7 to 13 (spec/components/Kanban.md): DragSession, swimlanes, optimistic move,
 * undo, readOnly, renderCard and instructions.
 */
import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import { Kanban, type KanbanProps, type KanbanMove } from '../src/entries/planning';
import { FilterBar } from '../src';
import * as main from '../src';

afterEach(cleanup);

const columns = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing', limit: 3 },
  { id: 'done', title: 'Done' }
];
const cards = [
  { id: 'a', columnId: 'todo', title: 'Write spec' },
  { id: 'b', columnId: 'todo', title: 'Review spec' },
  { id: 'c', columnId: 'doing', title: 'Build component' }
];

const filterFields = [
  {
    id: 'title',
    label: 'Title',
    type: 'text' as const,
    get: (card: { title: string }) => card.title
  }
];

const cardEl = (title: string) => screen.getByText(title).closest('li') as HTMLElement;
const live = () => document.querySelector('.fkc-kanban__live') as HTMLElement;
const cell = (id: string, lane?: string) =>
  document.querySelector(`[data-fkc-column-id="${id}"]${lane ? `[data-fkc-lane-id="${lane}"]` : ''}`) as HTMLElement;

/** jsdom has no layout: give each card a box so the drop index can be computed. */
const stubLayout = () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const list = this.parentElement ? [...this.parentElement.children] : [];
    const row = list.indexOf(this);
    const top = this.classList.contains('fkc-kanban__card') ? row * 100 : 0;
    return { x: 0, y: top, left: 0, top, right: 200, bottom: top + 80, width: 200, height: 80, toJSON: () => ({}) } as DOMRect;
  });
};

const drag = (title: string, to: HTMLElement, y: number) => {
  const card = cardEl(title);
  fireEvent.pointerDown(card, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
  fireEvent.pointerMove(to, { pointerId: 1, clientX: 100, clientY: y });
  fireEvent.pointerUp(to, { pointerId: 1, clientX: 100, clientY: y });
};

describe('Kanban — entry', () => {
  it('lives in the planning entry and no longer in the main entry (ADR-0006)', () => {
    expect(typeof Kanban).toBe('object');
    expect((main as Record<string, unknown>).Kanban).toBeUndefined();
  });
});

describe('Kanban — DragSession pointer drags (rule 7)', () => {
  it('a press that never moves 3 px is a click and moves nothing', () => {
    const onMove = vi.fn();
    render(<Kanban columns={columns} items={cards} onMove={onMove} />);
    const card = cardEl('Write spec');
    fireEvent.pointerDown(card, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(cell('doing'), { pointerId: 1, clientX: 11, clientY: 11 });
    fireEvent.pointerUp(cell('doing'), { pointerId: 1, clientX: 11, clientY: 11 });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('dropping between two cards reports the index', () => {
    stubLayout();
    const onMove = vi.fn();
    render(
      <Kanban
        columns={columns}
        items={[...cards, { id: 'd', columnId: 'doing', title: 'Test component' }]}
        onMove={onMove}
      />
    );
    // doing holds Build (0-80) and Test (100-180): y 90 is between them
    drag('Write spec', cell('doing'), 90);
    expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ cardId: 'a', fromColumnId: 'todo', toColumnId: 'doing', index: 1 }));
  });

  it('dropping below every card appends, above every card inserts first', () => {
    stubLayout();
    const onMove = vi.fn();
    render(<Kanban columns={columns} items={cards} onMove={onMove} />);
    drag('Write spec', cell('doing'), 500);
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ toColumnId: 'doing', index: 1 }));
    drag('Write spec', cell('doing'), 2);
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ toColumnId: 'doing', index: 0 }));
  });

  it('reorders inside the same column by pointer', () => {
    stubLayout();
    const onMove = vi.fn();
    render(<Kanban columns={columns} items={cards} onMove={onMove} />);
    drag('Write spec', cell('todo'), 500);
    expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ cardId: 'a', fromColumnId: 'todo', toColumnId: 'todo', index: 1 }));
  });

  it('a column at its limit refuses the drop and announces it', () => {
    stubLayout();
    const onMove = vi.fn();
    render(
      <Kanban
        columns={[{ id: 'todo', title: 'To do' }, { id: 'doing', title: 'Doing', limit: 1 }]}
        items={cards}
        onMove={onMove}
      />
    );
    drag('Write spec', cell('doing'), 50);
    expect(onMove).not.toHaveBeenCalled();
    expect(live().textContent?.trim()).toBe('Limit reached');
  });

  it('pointer cancel leaves the card and announces the cancel', () => {
    const onMove = vi.fn();
    render(<Kanban columns={columns} items={cards} onMove={onMove} />);
    fireEvent.pointerDown(cardEl('Write spec'), { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(cell('doing'), { pointerId: 1, clientX: 100, clientY: 50 });
    fireEvent.pointerCancel(cell('doing'), { pointerId: 1 });
    expect(onMove).not.toHaveBeenCalled();
    expect(live().textContent?.trim()).toBe('Move cancelled');
  });

  it('announces the pickup and the position while dragging', () => {
    render(<Kanban columns={columns} items={cards} onMove={vi.fn()} />);
    fireEvent.pointerDown(cardEl('Write spec'), { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(cell('todo'), { pointerId: 1, clientX: 100, clientY: 10 });
    expect(live().textContent?.trim()).toMatch(/^Picked up Write spec|^To do, position 1 of 3$/);
    fireEvent.pointerMove(cell('doing'), { pointerId: 1, clientX: 200, clientY: 10 });
    expect(live().textContent?.trim()).toBe('Doing, position 2 of 3');
  });
});

describe('Kanban — swimlanes (rule 8)', () => {
  const lanes = [
    { id: 'web', title: 'Web' },
    { id: 'api', title: 'API' }
  ];
  const laneCards = [
    { id: 'a', columnId: 'todo', laneId: 'web', title: 'Page' },
    { id: 'b', columnId: 'todo', laneId: 'api', title: 'Endpoint' },
    { id: 'c', columnId: 'doing', title: 'Unassigned goes to the first lane' }
  ];

  it('renders one section per lane with a heading and one cell per column', () => {
    render(<Kanban columns={columns} items={laneCards} lanes={lanes} />);
    const web = screen.getByRole('region', { name: 'Web' });
    expect(within(web).getByRole('heading', { name: 'Web' })).toBeTruthy();
    expect(web.querySelectorAll('[data-fkc-column-id]')).toHaveLength(3);
    expect(within(web).getByText('Page')).toBeTruthy();
    expect(within(web).getByText('Unassigned goes to the first lane')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'API' })).getByText('Endpoint')).toBeTruthy();
  });

  it('a drop into a cell reports the column and the lane', () => {
    stubLayout();
    const onMove = vi.fn();
    render(<Kanban columns={columns} items={laneCards} lanes={lanes} onMove={onMove} />);
    drag('Page', cell('done', 'api'), 10);
    expect(onMove).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: 'a', fromLaneId: 'web', toLaneId: 'api', toColumnId: 'done', index: 0 })
    );
  });

  it('the limit counts a column across lanes', () => {
    render(
      <Kanban
        columns={[{ id: 'todo', title: 'To do', limit: 2 }]}
        lanes={lanes}
        items={[
          { id: 'a', columnId: 'todo', laneId: 'web', title: 'Page' },
          { id: 'b', columnId: 'todo', laneId: 'api', title: 'Endpoint' }
        ]}
      />
    );
    expect(screen.getAllByText('Limit reached').length).toBeGreaterThan(0);
    expect(screen.getAllByText('2 / 2').length).toBeGreaterThan(0);
  });
});

describe('Kanban — optimistic move and undo (rules 9 and 10)', () => {
  function Controlled({ onMove, ...props }: Partial<KanbanProps> & { onMove: (move: KanbanMove) => void | Promise<void> }) {
    const [list, setList] = useState(cards);
    return (
      <Kanban
        columns={columns}
        items={list}
        {...props}
        onMove={(move) => {
          const result = onMove(move);
          setList((previous) => previous.map((card) => (card.id === move.cardId ? { ...card, columnId: move.toColumnId } : card)));
          return result;
        }}
      />
    );
  }

  it('shows the card in the target at once, before the consumer updates the cards', () => {
    render(<Kanban columns={columns} items={cards} onMove={() => new Promise<void>(() => undefined)} />);
    fireEvent.click(within(cardEl('Write spec')).getByRole('button', { name: 'Move to' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    expect(within(cell('done')).getByText('Write spec')).toBeTruthy();
    expect(within(cell('todo')).queryByText('Write spec')).toBeNull();
  });

  it('restores the card and announces the failure when the promise rejects', async () => {
    render(<Kanban columns={columns} items={cards} onMove={() => Promise.reject(new Error('no'))} />);
    fireEvent.click(within(cardEl('Write spec')).getByRole('button', { name: 'Move to' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    });
    expect(within(cell('todo')).getByText('Write spec')).toBeTruthy();
    expect(live().textContent?.trim()).toBe('Move failed, the card was restored');
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('a new cards array replaces the optimistic state', () => {
    const { rerender } = render(<Kanban columns={columns} items={cards} onMove={() => new Promise<void>(() => undefined)} />);
    fireEvent.click(within(cardEl('Write spec')).getByRole('button', { name: 'Move to' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    rerender(<Kanban columns={columns} items={[...cards]} onMove={() => undefined} />);
    expect(within(cell('todo')).getByText('Write spec')).toBeTruthy();
  });

  it('offers Undo after a move; it sends the inverse move once and hides', () => {
    const onMove = vi.fn();
    render(<Controlled onMove={onMove} />);
    fireEvent.click(within(cardEl('Write spec')).getByRole('button', { name: 'Move to' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    const undo = screen.getByRole('button', { name: 'Undo' });
    fireEvent.click(undo);
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ cardId: 'a', fromColumnId: 'done', toColumnId: 'todo', index: 0 }));
    expect(live().textContent?.trim()).toBe('Move undone');
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('undo={false} offers no Undo button', () => {
    render(<Controlled onMove={vi.fn()} undo={false} />);
    fireEvent.click(within(cardEl('Write spec')).getByRole('button', { name: 'Move to' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('refuses an undo whose original column is now full (T1235)', () => {
    const onMove = vi.fn();
    render(
      <Kanban
        columns={[{ id: 'todo', title: 'To do', limit: 1 }, { id: 'doing', title: 'Doing' }]}
        items={cards}
        onMove={onMove}
      />
    );
    fireEvent.click(within(cardEl('Write spec')).getByRole('button', { name: 'Move to' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Doing' }));
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(live().textContent?.trim()).toBe('Limit reached');
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('draws the card menu with the more-horizontal icon', () => {
    render(<Kanban columns={columns} items={cards} />);
    const trigger = within(cardEl('Write spec')).getByRole('button', { name: 'Move to' });
    expect(trigger.querySelector('svg.fkc-icon')).not.toBeNull();
    expect(trigger.textContent).toBe('');
  });
});

describe('Kanban — filterBar', () => {
  it('renders the composed filter bar with the result count', async () => {
    render(
      <Kanban
        columns={columns}
        items={cards}
        filterBar={<FilterBar fields={filterFields} />}
      />
    );
    expect(await screen.findByRole('group', { name: 'Fields' })).toBeTruthy();
    expect(screen.getByText('3 results')).toBeTruthy();
  });

  it('hides non-matching cards and keeps empty columns with a hint', async () => {
    render(
      <Kanban
        columns={columns}
        items={cards}
        filterBar={<FilterBar fields={filterFields} />}
        filters={{
          search: '',
          filters: [{ field: 'title', operator: 'contains', value: 'Write' }]
        }}
      />
    );
    await screen.findByRole('group', { name: 'Fields' });
    expect(screen.getByText('Write spec')).toBeTruthy();
    expect(screen.queryByText('Review spec')).toBeNull();
    expect(screen.queryByText('Build component')).toBeNull();
    expect(screen.getAllByText('No matching cards').length).toBeGreaterThan(0);
    expect(screen.getByText('1 results')).toBeTruthy();
  });

  it('filters without a bar, so an external FilterBar can drive the board', () => {
    render(
      <Kanban
        columns={columns}
        items={cards}
        filters={{
          search: '',
          filters: [{ field: 'title', operator: 'contains', value: 'Write' }]
        }}
      />
    );
    expect(screen.getByText('Write spec')).toBeTruthy();
    expect(screen.queryByText('Build component')).toBeNull();
  });

  it('calls onFiltersChange when a quick filter is chosen', async () => {
    const onFiltersChange = vi.fn();
    render(
      <Kanban
        columns={columns}
        items={cards}
        filterBar={
          <FilterBar
            fields={filterFields}
            quickFilters={[
              {
                label: 'Only spec',
                state: {
                  search: '',
                  filters: [{ field: 'title', operator: 'contains', value: 'spec' }]
                }
              }
            ]}
          />
        }
        onFiltersChange={onFiltersChange}
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Only spec' }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      search: '',
      filters: [{ field: 'title', operator: 'contains', value: 'spec' }]
    });
    expect(screen.queryByText('Build component')).toBeNull();
  });
});

describe('Kanban — readOnly, renderCard and instructions (rules 11 to 13)', () => {
  it('readOnly renders no menu, starts no drag and ignores Alt arrows', () => {
    stubLayout();
    const onMove = vi.fn();
    render(<Kanban columns={columns} items={cards} onMove={onMove} readOnly />);
    expect(screen.queryByRole('button', { name: 'Move to' })).toBeNull();
    drag('Write spec', cell('doing'), 50);
    fireEvent.keyDown(cardEl('Write spec'), { key: 'ArrowRight', altKey: true });
    expect(onMove).not.toHaveBeenCalled();
    expect(cardEl('Write spec').tabIndex).toBe(0);
  });

  it('renderCard replaces the title and description inside the content wrapper', () => {
    render(
      <Kanban columns={columns} items={cards} renderCard={(card) => <strong data-testid="own">{card.title.toUpperCase()}</strong>} />
    );
    expect(screen.getAllByTestId('own').map((node) => node.textContent)).toContain('WRITE SPEC');
    const first = screen.getAllByTestId('own')[0]!.closest('li') as HTMLElement;
    expect(first.querySelector('.fkc-kanban__content')).not.toBeNull();
    expect(within(first).getByRole('button', { name: 'Move to' })).toBeTruthy();
    expect(screen.queryByText('Write spec')).toBeNull();
  });

  it('every card points at a hidden keyboard instruction', () => {
    render(<Kanban columns={columns} items={cards} />);
    const id = cardEl('Write spec').getAttribute('aria-describedby');
    const text = document.getElementById(id!);
    expect(text?.textContent).toContain('Alt with the arrow keys');
    expect(text?.textContent).toContain('Space picks up a card');
    expect(text?.closest('.fkc-visually-hidden')).not.toBeNull();
  });

  it('a card of an unknown column is not rendered and an unknown lane goes to the first lane', () => {
    render(
      <Kanban
        columns={columns}
        lanes={[{ id: 'web', title: 'Web' }]}
        items={[
          { id: 'x', columnId: 'nope', title: 'Lost' },
          { id: 'y', columnId: 'todo', laneId: 'ghost', title: 'Found' }
        ]}
      />
    );
    expect(screen.queryByText('Lost')).toBeNull();
    expect(within(screen.getByRole('region', { name: 'Web' })).getByText('Found')).toBeTruthy();
  });
});
