/**
 * Spec tests — Kanban (spec/components/Kanban.md; contract: src/Kanban/component.json)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { ForgeKCProvider } from '../src';
import { Kanban, type KanbanProps } from '../src/entries/planning';

afterEach(cleanup);

const columns = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing' },
  { id: 'done', title: 'Done' }
];

const cards = [
  { id: 'a', columnId: 'todo', title: 'Write spec' },
  { id: 'b', columnId: 'doing', title: 'Build component' }
];

const cardEl = (title: string) => screen.getByText(title).closest('li') as HTMLElement;
const columnEl = (id: string) =>
  document.querySelector(`[data-fkc-column-id="${id}"]`) as HTMLElement;
const live = () => document.querySelector('.fkc-kanban__live') as HTMLElement;

describe('Kanban — region, columns and limit (spec rule 1)', () => {
  it('region name, sections with heading counts and a card list', () => {
    render(
      <Kanban
        label="Sprint board"
        columns={[
          { id: 'todo', title: 'To do' },
          { id: 'doing', title: 'Doing', limit: 2 }
        ]}
        items={[
          { id: 'a', columnId: 'todo', title: 'Write spec' },
          { id: 'b', columnId: 'doing', title: 'Build component' },
          { id: 'c', columnId: 'doing', title: 'Review' }
        ]}
      />
    );

    const region = screen.getByRole('region', { name: 'Sprint board' });
    expect(region.className).toContain('fkc-kanban');

    const doing = columnEl('doing');
    const heading = within(doing).getByRole('heading');
    expect(doing.tagName).toBe('SECTION');
    expect(doing.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(heading.textContent).toContain('Doing');
    expect(heading.textContent).toContain('2 / 2');
    expect(within(doing).getByText('Limit reached')).toBeTruthy();
    expect(doing.querySelector('ul.fkc-kanban__cards')).toBeTruthy();
    expect(doing.querySelectorAll('li.fkc-kanban__card')).toHaveLength(2);

    const todo = columnEl('todo');
    expect(within(todo).getByRole('heading').textContent).toContain('1');
    expect(within(todo).queryByText('Limit reached')).toBeNull();
  });

  it('refuses a drop into a column at its limit and announces the refusal', () => {
    const onMove = vi.fn();
    render(
      <Kanban
        label="Sprint board"
        columns={[
          { id: 'todo', title: 'To do' },
          { id: 'doing', title: 'Doing', limit: 1 }
        ]}
        items={[
          { id: 'a', columnId: 'todo', title: 'Write spec' },
          { id: 'b', columnId: 'doing', title: 'Build component' }
        ]}
        onMove={onMove}
      />
    );

    const card = cardEl('Write spec');
    card.focus();
    fireEvent.keyDown(card, { key: 'ArrowRight', altKey: true });

    expect(onMove).not.toHaveBeenCalled();
    expect(live().textContent).toBe('Limit reached');
  });

  it('counts filtered-out cards against the WIP limit', () => {
    const onMove = vi.fn();
    render(
      <Kanban
        label="Sprint board"
        columns={[
          { id: 'todo', title: 'To do' },
          { id: 'doing', title: 'Doing', limit: 2 }
        ]}
        items={[
          { id: 'a', columnId: 'todo', title: 'Write spec' },
          { id: 'b', columnId: 'doing', title: 'Build component' },
          { id: 'c', columnId: 'doing', title: 'Review' }
        ]}
        filters={{ search: 'Write', filters: [] }}
        onMove={onMove}
      />
    );

    const card = cardEl('Write spec');
    card.focus();
    fireEvent.keyDown(card, { key: 'ArrowRight', altKey: true });

    expect(onMove).not.toHaveBeenCalled();
    expect(live().textContent).toBe('Limit reached');
  });

  it('Space grabs with an announcement, Escape cancels and Enter does not start a drag', () => {
    render(
      <Kanban
        label="Sprint board"
        columns={[
          { id: 'todo', title: 'To do' },
          { id: 'doing', title: 'Doing' }
        ]}
        items={[{ id: 'a', columnId: 'todo', title: 'Write spec' }]}
      />
    );
    const card = cardEl('Write spec');

    fireEvent.keyDown(card, { key: 'Enter' });
    expect(live().textContent).not.toContain('Picked up');

    fireEvent.keyDown(card, { key: ' ' });
    expect(live().textContent).toContain('Picked up Write spec');

    fireEvent.keyDown(card, { key: 'Escape' });
    expect(live().textContent).toContain('Move cancelled');
  });

  it('the instructions mention the Space grab', () => {
    render(<Kanban label="Sprint board" columns={[]} items={[]} />);
    expect(document.querySelector('.fkc-visually-hidden')?.textContent).toContain('Space picks up');
  });
});

describe('Kanban — pointer moves (spec rule 2)', () => {
  it('pointerdown, pointermove and pointerup drop the card in the tracked column', () => {
    const onMove = vi.fn();
    render(<Kanban label="Sprint board" columns={columns} items={cards} onMove={onMove} />);

    const card = cardEl('Write spec');
    const done = columnEl('done');
    fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(done, { pointerId: 1, clientX: 60, clientY: 10 });
    fireEvent.pointerUp(done, { pointerId: 1, clientX: 60, clientY: 10 });

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      cardId: 'a',
      fromColumnId: 'todo',
      toColumnId: 'done',
      index: 0
    });
  });
});

describe('Kanban — keyboard and menu moves (spec rule 3)', () => {
  it('every card has a Move to menu with the other columns; choosing one appends', () => {
    const onMove = vi.fn();
    render(<Kanban label="Sprint board" columns={columns} items={cards} onMove={onMove} />);

    const moveButtons = screen.getAllByRole('button', { name: 'Move to' });
    expect(moveButtons).toHaveLength(2);
    fireEvent.click(moveButtons[0]!);

    const menu = screen.getByRole('menu');
    expect(within(menu).queryByRole('menuitem', { name: 'To do' })).toBeNull();
    expect(within(menu).getByRole('menuitem', { name: 'Doing' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'Done' })).toBeTruthy();

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Done' }));
    expect(onMove).toHaveBeenCalledWith({
      cardId: 'a',
      fromColumnId: 'todo',
      toColumnId: 'done',
      index: 0
    });
  });

  it('Alt+ArrowRight and Alt+ArrowLeft move to the neighbouring column (mirrored in RTL)', () => {
    const onMove = vi.fn();
    const { unmount } = render(
      <Kanban label="Sprint board" columns={columns} items={cards} onMove={onMove} />
    );
    const leftToRight = cardEl('Write spec');
    leftToRight.focus();
    fireEvent.keyDown(leftToRight, { key: 'ArrowRight', altKey: true });
    expect(onMove).toHaveBeenLastCalledWith({
      cardId: 'a',
      fromColumnId: 'todo',
      toColumnId: 'doing',
      index: 1
    });
    unmount();

    render(
      <div dir="rtl">
        <Kanban label="Sprint board" columns={columns} items={cards} onMove={onMove} />
      </div>
    );
    const rightToLeft = cardEl('Write spec');
    rightToLeft.focus();
    fireEvent.keyDown(rightToLeft, { key: 'ArrowLeft', altKey: true });
    expect(onMove).toHaveBeenLastCalledWith({
      cardId: 'a',
      fromColumnId: 'todo',
      toColumnId: 'doing',
      index: 1
    });
  });

  it('Alt+ArrowUp and Alt+ArrowDown reorder inside the column and stop at the edges', () => {
    const onMove = vi.fn();
    const twoCards = [
      { id: 'a', columnId: 'todo', title: 'Write spec' },
      { id: 'c', columnId: 'todo', title: 'Review' }
    ];
    const { rerender } = render(<Kanban label="Sprint board" columns={columns} items={twoCards} onMove={onMove} />);

    const review = cardEl('Review');
    review.focus();
    fireEvent.keyDown(review, { key: 'ArrowUp', altKey: true });
    expect(onMove).toHaveBeenLastCalledWith({
      cardId: 'c',
      fromColumnId: 'todo',
      toColumnId: 'todo',
      index: 0
    });

    // an unapplied move is dropped when the consumer sends a fresh cards array
    rerender(<Kanban label="Sprint board" columns={columns} items={[...twoCards]} onMove={onMove} />);
    const spec = cardEl('Write spec');
    spec.focus();
    fireEvent.keyDown(spec, { key: 'ArrowDown', altKey: true });
    expect(onMove).toHaveBeenLastCalledWith({
      cardId: 'a',
      fromColumnId: 'todo',
      toColumnId: 'todo',
      index: 1
    });

    rerender(<Kanban label="Sprint board" columns={columns} items={[...twoCards]} onMove={onMove} />);
    const calls = onMove.mock.calls.length;
    fireEvent.keyDown(cardEl('Write spec'), { key: 'ArrowUp', altKey: true });
    expect(onMove).toHaveBeenCalledTimes(calls);
  });
});

describe('Kanban — announcements and focus (spec rule 4)', () => {
  const ControlledBoard = ({ onMove }: Pick<KanbanProps, 'onMove'>) => {
    const [current, setCurrent] = useState(cards);
    return (
      <Kanban
        label="Sprint board"
        columns={columns}
        items={current}
        onMove={(move) => {
          onMove?.(move);
          setCurrent((previous) => {
            const card = previous.find((candidate) => candidate.id === move.cardId);
            if (!card) return previous;
            const next = previous.filter((candidate) => candidate.id !== move.cardId);
            next.splice(move.index, 0, { ...card, columnId: move.toColumnId });
            return next;
          });
        }}
      />
    );
  };

  it('announces a move politely and returns focus to the moved card', () => {
    render(<ControlledBoard />);
    const card = cardEl('Write spec');
    card.focus();

    fireEvent.keyDown(card, { key: 'ArrowRight', altKey: true });

    expect(live().getAttribute('role')).toBe('status');
    expect(live().getAttribute('aria-live')).toBe('polite');
    expect(live().textContent).toBe('Moved to Doing');

    const moved = cardEl('Write spec');
    expect(columnEl('doing').contains(moved)).toBe(true);
    expect(document.activeElement).toBe(moved);
  });

  it('texts override the visible labels, the count and the announcement', () => {
    const onMove = vi.fn();
    render(
      <Kanban
        label="Sprint board"
        columns={[
          { id: 'todo', title: 'To do' },
          { id: 'doing', title: 'Doing', limit: 1 },
          { id: 'done', title: 'Done' }
        ]}
        items={cards}
        onMove={onMove}
        texts={{
          moveTo: 'Move card',
          limitReached: 'Column full',
          moved: 'Sent to {column}',
          cards: '{count} items'
        }}
      />
    );

    expect(screen.getAllByRole('button', { name: 'Move card' })).toHaveLength(2);
    expect(columnEl('doing').querySelector('ul')!.getAttribute('aria-label')).toBe('1 items');
    expect(within(columnEl('doing')).getByText('Column full')).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Move card' })[0]!);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    expect(live().textContent).toBe('Sent to Done');
  });

  it('reads provider texts when the prop omits them', () => {
    render(
      <ForgeKCProvider texts={{ 'kanban.moveTo': 'From provider' }}>
        <Kanban label="Sprint board" columns={columns} items={cards} />
      </ForgeKCProvider>
    );
    expect(screen.getAllByRole('button', { name: 'From provider' })).toHaveLength(2);
  });

  it('opens a card through onOpen', () => {
    const onOpen = vi.fn();
    render(
      <Kanban
        label="Sprint board"
        columns={columns}
        items={cards}
        onOpen={onOpen}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Write spec' }));
    expect(onOpen).toHaveBeenCalledWith('a');
  });
});

describe('Kanban — horizontal scrolling (spec rule 5)', () => {
  it('the board is a scroll container and columns use a minimum inline size token', () => {
    const { container } = render(
      <Kanban label="Sprint board" columns={columns} items={cards} />
    );
    expect(container.querySelector('.fkc-kanban__board')).toBeTruthy();

    const css = readFileSync(
      path.resolve(__dirname, '..', '..', 'styles', 'src', 'components', 'kanban.css'),
      'utf8'
    );
    expect(css).toContain('@layer fkc.components');
    expect(css).toContain('overflow-inline: auto');
    expect(css).toContain('max-inline-size: 100%');
    expect(css).toContain('--_column-min-inline-size: var(--fkc-size-256)');
    expect(css).toContain('min-inline-size: var(--fkc-kanban-column-min-inline-size, var(--_column-min-inline-size))');
  });
});

describe('Kanban — audit fixes', () => {
  it('announces the same move again when it is repeated', () => {
    const onMove = vi.fn();
    const { rerender } = render(<Kanban label="Board" columns={columns} items={cards} onMove={onMove} />);
    const card = cardEl('Write spec');
    fireEvent.keyDown(card, { key: 'ArrowRight', altKey: true });
    const first = live().textContent;
    // the consumer did not apply the move: a fresh cards array puts the board back
    rerender(<Kanban label="Board" columns={columns} items={[...cards]} onMove={onMove} />);
    fireEvent.keyDown(cardEl('Write spec'), { key: 'ArrowRight', altKey: true });
    const second = live().textContent;
    expect(first).toBeTruthy();
    expect(second).not.toBe(first);
    expect(second!.trim()).toBe(first!.trim());
  });

  it('a cancelled pointer gesture leaves no stale drag', () => {
    const onMove = vi.fn();
    render(<Kanban label="Board" columns={columns} items={cards} onMove={onMove} />);
    const board = document.querySelector('.fkc-kanban') as HTMLElement;
    const handle = cardEl('Write spec');
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0 });
    fireEvent.pointerCancel(board, { pointerId: 1 });
    fireEvent.pointerUp(columnEl('done'), { pointerId: 1 });
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe('Kanban — customization contract', () => {
  it('applies props from components.defaults.Kanban and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Kanban: { density: 'compact', readOnly: true } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Kanban label="Board" columns={columns} items={cards} />
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-kanban') as HTMLElement;
    expect(root.getAttribute('data-fkc-density')).toBe('compact');
    expect(root.hasAttribute('data-fkc-readonly')).toBe(true);
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Kanban label="Board" columns={columns} items={cards} density="comfortable" readOnly={false} />
      </ForgeKCProvider>
    );
    const explicit = document.querySelector('.fkc-kanban') as HTMLElement;
    expect(explicit.getAttribute('data-fkc-density')).toBe('comfortable');
    expect(explicit.hasAttribute('data-fkc-readonly')).toBe(false);
  });

  it('puts classNames.root on the root and classNames.<part> on the parts', () => {
    render(
      <Kanban
        label="Board"
        columns={columns}
        items={cards}
        className="root-class"
        classNames={{ root: 'named-root', board: 'board-class', column: 'column-class', card: 'card-class' }}
      />
    );
    const root = document.querySelector('.fkc-kanban') as HTMLElement;
    expect(root.className).toBe('fkc-kanban named-root root-class');
    expect((document.querySelector('.fkc-kanban__board') as HTMLElement).className).toBe(
      'fkc-kanban__board board-class'
    );
    expect(columnEl('todo').className).toContain('column-class');
    expect(cardEl('Write spec').className).toBe('fkc-kanban__card card-class');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(
      <Kanban unstyled className="app-kanban" label="Board" columns={columns} items={cards} />
    );
    const root = document.querySelector('div.app-kanban') as HTMLElement;
    expect(root.className).toBe('app-kanban');
    expect(root.getAttribute('role')).toBe('region');
    expect(root.getAttribute('aria-label')).toBe('Board');
    expect(root.hasAttribute('data-fkc-density')).toBe(true);
    expect(cardEl('Write spec').className).toBe('');
    expect(document.querySelector('.fkc-kanban__board')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Kanban
        label="Board"
        columns={columns}
        items={cards}
        data-testid="kanban-root"
        style={{ width: '40rem' }}
        styles={{ card: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('kanban-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('40rem');
    expect(cardEl('Write spec').style.color).toBe('red');
  });

  it('feeds color and background into the component tokens', () => {
    render(
      <Kanban label="Board" columns={columns} items={cards} color="#111111" background="--brand-bg" />
    );
    const root = document.querySelector('.fkc-kanban') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-kanban-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-kanban-bg')).toBe('var(--brand-bg)');
  });
});
