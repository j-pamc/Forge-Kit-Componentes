/**
 * Kanban improvements — cards, columns, pointer/keyboard moves, empty and loading states.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Kanban, type KanbanMove } from '../src/entries/planning';

afterEach(cleanup);

const columns = [
  { id: 'todo', title: 'To do', color: 'var(--fkc-chart-1)' },
  { id: 'doing', title: 'Doing', limit: 2 },
  { id: 'done', title: 'Done' }
];
const cards = [
  {
    id: 'a',
    columnId: 'todo',
    title: 'Write spec',
    description: 'A long description that has to be clamped to two lines in the card',
    assignee: 'Ana Silva',
    dueDate: '2020-01-01',
    priority: 'high' as const,
    labels: ['docs']
  },
  { id: 'b', columnId: 'doing', title: 'Build' },
  { id: 'c', columnId: 'doing', title: 'Review' }
];

const cardEl = (title: string) => screen.getByText(title).closest('li') as HTMLElement;
const columnEl = (id: string) =>
  document.querySelector(`[data-fkc-column-id="${id}"]`) as HTMLElement;
const live = () => document.querySelector('.fkc-kanban__live') as HTMLElement;

describe('Kanban — card content and density', () => {
  it('renders the meta row with an assignee avatar, overdue date, priority and label chips', () => {
    render(<Kanban columns={columns} cards={cards} />);
    const card = cardEl('Write spec');
    expect(card.querySelector('.fkc-kanban__description')).not.toBeNull();
    expect(within(card).getByRole('img', { name: 'Ana Silva' }).textContent).toBe('AS');
    const due = within(card).getByText('Jan 1, 2020');
    expect(due.getAttribute('data-fkc-overdue')).toBe('');
    // The date stays in the accessible name, with the state added.
    expect(due.getAttribute('aria-label')).toBe('Jan 1, 2020. Overdue');
    expect(due.getAttribute('datetime')).toBe('2020-01-01');
    expect(within(card).getByRole('img', { name: 'Priority: high' })).toBeTruthy();
    expect(within(card).getByText('docs')).toBeTruthy();
  });

  it('writes due dates in the locale and takes today from the prop', () => {
    const dated = [{ id: 'x', columnId: 'todo', title: 'Dated', dueDate: '2026-11-20' }];
    const { rerender } = render(<Kanban columns={columns} cards={dated} locale="pt-AO" today="2026-11-19" />);
    expect(screen.getByText('20/11/2026')).toBeTruthy();
    expect(document.querySelector('.fkc-kanban__due')!.hasAttribute('data-fkc-overdue')).toBe(false);
    rerender(<Kanban columns={columns} cards={dated} locale="pt-AO" today="2026-11-21" />);
    expect(document.querySelector('.fkc-kanban__due')!.hasAttribute('data-fkc-overdue')).toBe(true);
  });

  it('honours density="compact"', () => {
    const { container } = render(<Kanban columns={columns} cards={cards} density="compact" />);
    expect(container.querySelector('.fkc-kanban')?.getAttribute('data-fkc-density')).toBe('compact');
  });
});

describe('Kanban — WIP warning and collapse', () => {
  it('warns when a column exceeds its work-in-progress limit', () => {
    render(
      <Kanban
        columns={columns}
        cards={[...cards, { id: 'd', columnId: 'doing', title: 'Third' }]}
      />
    );
    const doing = columnEl('doing');
    expect(doing.getAttribute('data-fkc-wip-exceeded')).toBe('');
    expect(within(doing).getByText('WIP limit exceeded')).toBeTruthy();
    expect(within(doing).getByRole('heading').textContent).toContain('3 / 2');
  });

  it('collapses a column to a strip and expands it again', () => {
    render(<Kanban columns={columns} cards={cards} />);
    const todo = columnEl('todo');
    const details = todo.querySelector('.fkc-kanban__column-body') as HTMLDetailsElement;
    const summary = todo.querySelector('.fkc-kanban__collapse') as HTMLElement;
    expect(details.open).toBe(true);
    fireEvent.click(summary);
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(within(todo).getByText('Write spec')).toBeTruthy();
  });
});

describe('Kanban — adding cards, empty state and skeleton', () => {
  it('calls onCardAdd with the column id', () => {
    const onCardAdd = vi.fn();
    render(<Kanban columns={columns} cards={cards} onCardAdd={onCardAdd} />);
    fireEvent.click(within(columnEl('doing')).getByRole('button', { name: /Add card/ }));
    expect(onCardAdd).toHaveBeenCalledWith('doing');
  });

  it('shows an empty column state and a loading skeleton', () => {
    const { rerender } = render(<Kanban columns={columns} cards={[]} />);
    expect(within(columnEl('todo')).getByText('No cards yet')).toBeTruthy();
    rerender(<Kanban columns={columns} cards={[]} loading />);
    expect(document.querySelector('.fkc-kanban')?.getAttribute('data-fkc-loading')).toBe('');
    expect(document.querySelectorAll('.fkc-kanban__skeleton').length).toBeGreaterThan(0);
    expect(screen.queryByText('No cards yet')).toBeNull();
  });
});

describe('Kanban — keyboard grab mode and drag placeholder', () => {
  it('announces pickup, move, cancel and drop', () => {
    const onMove = vi.fn();
    const freeColumns = columns.map(({ id, title }) => ({ id, title }));
    render(<Kanban columns={freeColumns} cards={cards} onMove={onMove} />);
    const card = cardEl('Write spec');
    card.focus();

    fireEvent.keyDown(card, { key: ' ' });
    expect(live().textContent?.trim()).toBe('Picked up Write spec');
    fireEvent.keyDown(card, { key: 'ArrowRight' });
    expect(live().textContent?.trim()).toBe('To do, position 1 of 3');
    fireEvent.keyDown(card, { key: 'ArrowRight' });
    expect(live().textContent?.trim()).toBe('Doing, position 2 of 3');
    fireEvent.keyDown(card, { key: ' ' });
    expect(onMove).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: 'a', toColumnId: 'doing' } as Partial<KanbanMove>)
    );
    expect(live().textContent?.trim()).toBe('Card dropped');
    fireEvent.keyDown(cardEl('Write spec'), { key: ' ' });
    expect(live().textContent?.trim()).toBe('Picked up Write spec');
    fireEvent.keyDown(cardEl('Write spec'), { key: 'Escape' });
    expect(live().textContent?.trim()).toBe('Move cancelled');
  });

  it('draws a placeholder with the dragged card height while dragging', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const height = this.classList.contains('fkc-kanban__card') ? 96 : 0;
        return { x: 0, y: 0, left: 0, top: 0, right: 200, bottom: height, width: 200, height, toJSON: () => ({}) } as DOMRect;
      }
    );
    const card = { id: 'x', columnId: 'todo', title: 'Drag me' };
    render(<Kanban columns={columns} cards={[card]} onMove={vi.fn()} />);
    fireEvent.pointerDown(cardEl('Drag me'), { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(columnEl('doing'), { pointerId: 1, clientX: 100, clientY: 20 });
    const placeholder = document.querySelector('.fkc-kanban__placeholder') as HTMLElement;
    expect(placeholder).not.toBeNull();
    expect(placeholder.style.blockSize).toBe('96px');
    const css = readFileSync(
      path.resolve(__dirname, '..', '..', 'styles', 'src', 'components', 'kanban.css'),
      'utf8'
    );
    expect(css).toContain('.fkc-kanban__placeholder::before');
    vi.restoreAllMocks();
  });
});
