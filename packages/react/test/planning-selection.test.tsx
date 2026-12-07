/**
 * Shared planning API — selected/defaultSelected/onSelect, href, readOnly and filters on Kanban, Scheduler and Gantt.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Gantt, Kanban, type GanttTask } from '../src/entries/planning';
import { Scheduler } from '../src';

afterEach(cleanup);

const columns = [
  { id: 'todo', title: 'To do' },
  { id: 'done', title: 'Done' }
];
const cards = [
  { id: 'a', columnId: 'todo', title: 'Write spec', href: '/cards/a' },
  { id: 'b', columnId: 'todo', title: 'Build' }
];
const cardEl = (title: string) => screen.getByText(title).closest('li') as HTMLElement;

describe('Kanban — href and selection', () => {
  it('renders a link for a card with href and keeps the others as plain content', () => {
    render(<Kanban columns={columns} cards={cards} />);
    const link = cardEl('Write spec').querySelector('a');
    expect(link?.getAttribute('href')).toBe('/cards/a');
    expect(cardEl('Build').querySelector('a')).toBeNull();
  });

  it('marks the defaultSelected card and follows the controlled value', () => {
    const { rerender } = render(<Kanban columns={columns} cards={cards} defaultSelected="b" />);
    expect(cardEl('Build').hasAttribute('data-fkc-selected')).toBe(true);
    expect(cardEl('Write spec').hasAttribute('data-fkc-selected')).toBe(false);
    rerender(<Kanban columns={columns} cards={cards} selected="a" />);
    expect(cardEl('Write spec').hasAttribute('data-fkc-selected')).toBe(true);
    expect(cardEl('Build').hasAttribute('data-fkc-selected')).toBe(false);
  });

  it('reports a selection through onSelect when the card is opened', () => {
    const onSelect = vi.fn();
    render(<Kanban columns={columns} cards={cards} onOpen={() => {}} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: /Build/ }));
    expect(onSelect).toHaveBeenCalledWith('b');
  });
});

describe('Scheduler — selection, readOnly and today', () => {
  const events = [
    { id: 'e1', title: 'Planning', start: '2026-11-12T09:00', end: '2026-11-12T10:00' },
    { id: 'e2', title: 'Review', start: '2026-11-13T14:00', end: '2026-11-13T15:00' }
  ];
  const eventEl = (id: string) => document.querySelector(`[data-fkc-event="${id}"]`) as HTMLElement;

  it('marks the selected event and calls onSelect on click', () => {
    const onSelect = vi.fn();
    render(<Scheduler label="Cal" defaultDate="2026-11-12" events={events} defaultSelected="e2" onSelect={onSelect} />);
    expect(eventEl('e2').hasAttribute('data-fkc-selected')).toBe(true);
    expect(eventEl('e1').hasAttribute('data-fkc-selected')).toBe(false);
    fireEvent.click(eventEl('e1'));
    expect(onSelect).toHaveBeenCalledWith('e1');
    expect(eventEl('e1').hasAttribute('data-fkc-selected')).toBe(true);
  });

  it('does not move the selection when controlled', () => {
    render(<Scheduler label="Cal" defaultDate="2026-11-12" events={events} selected="e1" />);
    fireEvent.click(eventEl('e2'));
    expect(eventEl('e1').hasAttribute('data-fkc-selected')).toBe(true);
    expect(eventEl('e2').hasAttribute('data-fkc-selected')).toBe(false);
  });

  it('readOnly never calls onCreate', () => {
    const onCreate = vi.fn();
    render(<Scheduler label="Cal" defaultDate="2026-11-12" events={events} readOnly onCreate={onCreate} />);
    const slot = document.querySelector<HTMLElement>('[data-fkc-slot]');
    if (slot) {
      fireEvent.pointerDown(slot);
      fireEvent.pointerUp(slot);
      fireEvent.click(slot);
      fireEvent.doubleClick(slot);
    }
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('the Today button goes to the `today` prop instead of the system date', () => {
    render(<Scheduler label="Cal" defaultDate="2026-01-05" today="2026-11-12" events={events} />);
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(eventEl('e1')).not.toBeNull();
  });
});

describe('Gantt — selection, filters and readOnly', () => {
  const tasks: GanttTask[] = [
    { id: 'a', name: 'Design', start: '2026-11-16', end: '2026-11-18' },
    { id: 'b', name: 'Build', start: '2026-11-19', end: '2026-11-24', dependsOn: ['a'] }
  ];
  const bar = (id: string) => document.querySelector<HTMLElement>(`.fkc-gantt__bar[data-fkc-task="${id}"]`);

  it('calls onSelect with the task id when a bar is opened', () => {
    const onSelect = vi.fn();
    render(<Gantt tasks={tasks} onSelect={onSelect} />);
    fireEvent.click(bar('b')!);
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('opens the details of the controlled selected task', () => {
    render(<Gantt tasks={tasks} selected="a" />);
    expect(screen.getAllByText('Design').length).toBeGreaterThan(0);
    expect(document.querySelector('.fkc-gantt__details')).not.toBeNull();
  });

  it('filters tasks from controlled `filters` and reports changes', () => {
    const { rerender } = render(<Gantt tasks={tasks} filters={{ search: '', filters: [] }} onFiltersChange={() => {}} />);
    expect(bar('a')).not.toBeNull();
    expect(bar('b')).not.toBeNull();
    rerender(<Gantt tasks={tasks} filters={{ search: 'Build', filters: [] }} onFiltersChange={() => {}} />);
    expect(bar('b')).not.toBeNull();
    expect(bar('a')).toBeNull();
  });

  it('readOnly never calls onTaskChange', () => {
    const onTaskChange = vi.fn();
    render(<Gantt tasks={tasks} readOnly onTaskChange={onTaskChange} />);
    const target = bar('a')!;
    fireEvent.keyDown(target, { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(target, { key: 'ArrowRight', shiftKey: true });
    expect(onTaskChange).not.toHaveBeenCalled();
  });
});
