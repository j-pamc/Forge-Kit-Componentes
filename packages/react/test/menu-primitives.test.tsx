/**
 * Internal menu primitives: MenuSurface (role="menu" engine) and MenuContext (right-click area).
 * They are not public API — Menu composes them — but they carry behaviour worth testing directly.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MenuSurface } from '../src/DropdownMenu';
import { MenuContext } from '../src/ContextMenu';

afterEach(cleanup);

const items = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' }
];

describe('MenuSurface (internal)', () => {
  it('is a named menu with roving focus and closes on Tab', () => {
    const onClose = vi.fn();
    render(<MenuSurface id="test-menu" label="Actions" items={items} onClose={onClose} />);

    const menu = screen.getByRole('menu', { name: 'Actions' });
    const entries = within(menu).getAllByRole('menuitem');
    expect(entries).toHaveLength(2);
    expect(document.activeElement).toBe(entries[0]);

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(entries[1]);

    fireEvent.keyDown(menu, { key: 'Tab' });
    expect(onClose).toHaveBeenCalled();
  });

  it('skips disabled entries with the arrow keys', () => {
    render(
      <MenuSurface
        id="test-menu"
        label="Actions"
        items={[...items, { id: 'c', label: 'Gamma', disabled: true }]}
        onClose={() => {}}
      />
    );
    const menu = screen.getByRole('menu');
    const entries = within(menu).getAllByRole('menuitem');

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(entries[1]);
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    // Gamma is disabled: the roving focus wraps back to Alpha.
    expect(document.activeElement).toBe(entries[0]);
  });
});

describe('MenuContext (internal)', () => {
  it('opens a menu from a right click on the area', () => {
    render(
      <MenuContext label="Row actions" items={[{ id: 'edit', label: 'Edit' }]}>
        <div data-testid="area">Row</div>
      </MenuContext>
    );

    fireEvent.contextMenu(screen.getByTestId('area'));
    const menu = screen.getByRole('menu', { name: 'Row actions' });
    expect(within(menu).getByRole('menuitem', { name: 'Edit' })).toBeTruthy();
  });
});
