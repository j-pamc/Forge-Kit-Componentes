/**
 * Spec tests — ListGroup ordered and reorderable lists (spec/components/ListGroup.md)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ListGroup } from '../src';

afterEach(cleanup);

const team = [
  { id: 'a', title: 'Ada' },
  { id: 'b', title: 'Grace' },
  { id: 'c', title: 'Linus' }
];

const titles = () =>
  Array.from(document.querySelectorAll('.fkc-list-group__title')).map((node) => node.textContent);

const row = (title: string) => screen.getByText(title).closest('.fkc-list-group__text') as HTMLElement;

describe('ListGroup — ordered', () => {
  it('renders an ol with visible numbers', () => {
    render(
      <ListGroup
        label="Steps"
        ordered
        items={[
          { id: 'a', title: 'Plan' },
          { id: 'b', title: 'Build' }
        ]}
      />
    );
    expect(screen.getByRole('list', { name: 'Steps' }).tagName).toBe('OL');
    const numbers = Array.from(document.querySelectorAll('.fkc-list-group__number')).map(
      (node) => node.textContent
    );
    expect(numbers).toEqual(['1.', '2.']);
  });
});

describe('ListGroup — reorder by keyboard', () => {
  it('Alt+ArrowDown moves the focused item, calls onReorder and keeps focus on it', () => {
    const onReorder = vi.fn();
    render(<ListGroup label="Team" reorderable onReorder={onReorder} items={team} />);
    const ada = row('Ada');
    ada.focus();
    fireEvent.keyDown(ada, { key: 'ArrowDown', altKey: true });
    expect(onReorder).toHaveBeenLastCalledWith(['b', 'a', 'c']);
    expect(titles()).toEqual(['Grace', 'Ada', 'Linus']);
    expect(document.activeElement).toBe(ada);
    expect(screen.getByRole('status').textContent).toBe('Ada moved to position 2 of 3');
  });

  it('Alt+End and Alt+Home move to the bottom and the top', () => {
    const onReorder = vi.fn();
    const { unmount } = render(<ListGroup label="Team" reorderable onReorder={onReorder} items={team} />);
    fireEvent.keyDown(row('Ada'), { key: 'End', altKey: true });
    expect(onReorder).toHaveBeenLastCalledWith(['b', 'c', 'a']);
    unmount();

    const second = vi.fn();
    render(<ListGroup label="Team" reorderable onReorder={second} items={team} />);
    fireEvent.keyDown(row('Linus'), { key: 'Home', altKey: true });
    expect(second).toHaveBeenLastCalledWith(['c', 'a', 'b']);
    expect(screen.getByRole('status').textContent).toBe('Linus moved to position 1 of 3');
  });

  it('a disabled item does not move and nothing moves past it', () => {
    const onReorder = vi.fn();
    render(
      <ListGroup
        label="Team"
        reorderable
        onReorder={onReorder}
        items={[
          { id: 'a', title: 'Ada' },
          { id: 'b', title: 'Grace', disabled: true },
          { id: 'c', title: 'Linus' }
        ]}
      />
    );
    fireEvent.keyDown(row('Ada'), { key: 'ArrowDown', altKey: true });
    fireEvent.keyDown(row('Linus'), { key: 'ArrowUp', altKey: true });
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('a controlled order is respected until the parent changes it', () => {
    const onReorder = vi.fn();
    render(
      <ListGroup label="Team" reorderable order={['c', 'b', 'a']} onReorder={onReorder} items={team} />
    );
    expect(titles()).toEqual(['Linus', 'Grace', 'Ada']);
    fireEvent.keyDown(row('Linus'), { key: 'ArrowDown', altKey: true });
    expect(onReorder).toHaveBeenLastCalledWith(['b', 'c', 'a']);
    expect(titles()).toEqual(['Linus', 'Grace', 'Ada']);
  });

  it('defaultOrder seeds an uncontrolled list', () => {
    render(<ListGroup label="Team" reorderable defaultOrder={['c', 'a', 'b']} items={team} />);
    expect(titles()).toEqual(['Linus', 'Ada', 'Grace']);
  });
});

describe('ListGroup — move buttons', () => {
  it('reorderControls act on the selected item', () => {
    const onReorder = vi.fn();
    render(
      <ListGroup label="Team" reorderable reorderControls defaultSelected="b" onReorder={onReorder} items={team} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Move up' }));
    expect(onReorder).toHaveBeenLastCalledWith(['b', 'a', 'c']);
    fireEvent.click(screen.getByRole('button', { name: 'Move to bottom' }));
    expect(onReorder).toHaveBeenLastCalledWith(['a', 'c', 'b']);
    expect(screen.getByRole('toolbar', { name: 'Reorder controls' })).toBeTruthy();
  });

  it('move buttons are disabled without a selection', () => {
    render(<ListGroup label="Team" reorderable reorderControls items={team} />);
    expect((screen.getByRole('button', { name: 'Move up' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('ListGroup — pointer drag', () => {
  it('dragging a row by its grip moves it to the row under the pointer', () => {
    const onReorder = vi.fn();
    render(<ListGroup label="Team" reorderable onReorder={onReorder} items={team} />);
    team.forEach((item, index) => {
      row(item.title).getBoundingClientRect = () =>
        ({ top: index * 40, bottom: index * 40 + 40, left: 0, right: 200 }) as DOMRect;
    });
    const grip = document.querySelectorAll('.fkc-list-group__grip')[0] as HTMLElement;
    fireEvent.pointerDown(grip, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(grip, { pointerId: 1, clientX: 10, clientY: 100 });
    fireEvent.pointerUp(grip, { pointerId: 1, clientX: 10, clientY: 100 });
    expect(onReorder).toHaveBeenLastCalledWith(['b', 'c', 'a']);
  });
});
