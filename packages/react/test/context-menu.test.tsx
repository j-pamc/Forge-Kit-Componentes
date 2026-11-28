/**
 * Spec tests — ContextMenu (spec/components/Menu.md, A17)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import { ContextMenu, ForgeKCProvider, Menu, type MenuItem } from '../src';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const items: MenuItem[] = [{ id: 'edit', label: 'Edit', onSelect: vi.fn() }];
const menu = () => document.querySelector('[role="menu"]') as HTMLElement | null;

/** jsdom/testing-library has no fireEvent.contextmenu — dispatch it directly. */
const fireContextMenu = (element: Element, init: MouseEventInit = {}) =>
  fireEvent(
    element,
    new MouseEvent('contextmenu', { bubbles: true, cancelable: true, ...init })
  );

describe('ContextMenu — triggers (spec rules 12-13)', () => {
  it('right click opens the menu at the cursor (native menu prevented)', () => {
    const { container } = render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    const target = screen.getByText('Target');
    const notPrevented = fireContextMenu(target, { clientX: 120, clientY: 80 });
    expect(notPrevented).toBe(false); // we showed ours instead
    expect(menu()).toBeTruthy();
    expect(menu()!.getAttribute('aria-label') ?? menu()!.getAttribute('aria-labelledby')).toBeTruthy();

    const anchor = container.querySelector('.fkc-context-menu__anchor') as HTMLElement;
    expect(anchor.style.left).toBe('120px');
    expect(anchor.style.top).toBe('80px');
  });

  it('Shift+F10 and the ContextMenu key open it (keyboard path)', () => {
    const { unmount } = render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    const target = screen.getByText('Target');
    fireEvent.keyDown(target, { key: 'F10', shiftKey: true });
    expect(menu()).toBeTruthy();
    unmount();

    render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    fireEvent.keyDown(screen.getByText('Target'), { key: 'ContextMenu' });
    expect(menu()).toBeTruthy();
  });

  it('touch long-press opens after 500ms and is cancelled by movement', () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    const target = screen.getByText('Target');
    fireEvent.pointerDown(target, { pointerType: 'touch', clientX: 10, clientY: 10 });
    expect(menu()).toBeNull();
    act(() => vi.advanceTimersByTime(499));
    expect(menu()).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(menu()).toBeTruthy();
    unmount();

    vi.useRealTimers();
    vi.useFakeTimers();
    render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    const t2 = screen.getByText('Target');
    fireEvent.pointerDown(t2, { pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.pointerMove(t2, { pointerType: 'touch', clientX: 40, clientY: 40 }); // >10px
    act(() => vi.advanceTimersByTime(600));
    expect(menu()).toBeNull();
  });

  it('mouse pointerdown does not start the long-press timer', () => {
    vi.useFakeTimers();
    render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    fireEvent.pointerDown(screen.getByText('Target'), { pointerType: 'mouse', clientX: 1, clientY: 1 });
    act(() => vi.advanceTimersByTime(700));
    expect(menu()).toBeNull();
  });
});

describe('ContextMenu — same engine as DropdownMenu (spec rules 4, 10, 14)', () => {
  it('keyboard: arrows move, Enter activates with onSelect + close, Escape closes', () => {
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ContextMenu
        items={[
          { id: 'edit', label: 'Edit', onSelect },
          { id: 'delete', label: 'Delete', onSelect }
        ]}
        onOpenChange={onOpenChange}
      >
        <p>Target</p>
      </ContextMenu>
    );
    fireContextMenu(screen.getByText('Target'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Edit' }));

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Delete' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('delete');
    expect(menu()).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    fireContextMenu(screen.getByText('Target'));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(menu()).toBeNull();
  });

  it('re-opening at a new position moves the anchor; a second open closes (toggle by outside click)', () => {
    const { container } = render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    fireContextMenu(screen.getByText('Target'), { clientX: 10, clientY: 10 });
    const anchor = container.querySelector('.fkc-context-menu__anchor') as HTMLElement;
    expect(anchor.style.left).toBe('10px');
    fireEvent.pointerDown(document.body);
    expect(menu()).toBeNull();

    fireContextMenu(screen.getByText('Target'), { clientX: 200, clientY: 150 });
    const anchor2 = container.querySelector('.fkc-context-menu__anchor') as HTMLElement;
    expect(anchor2.style.left).toBe('200px');
    expect(anchor2.style.top).toBe('150px');
  });
});

describe('Menu — contextmenu mode (merged ContextMenu)', () => {
  it('right click opens at the cursor and reports the open state', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Menu items={items} trigger="contextmenu" onOpenChange={onOpenChange}>
        <p>Area</p>
      </Menu>
    );
    fireContextMenu(screen.getByText('Area'), { clientX: 12, clientY: 34 });
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(menu()).toBeTruthy();
    const anchor = container.querySelector('.fkc-menu-anchor') as HTMLElement;
    expect(anchor.style.left).toBe('12px');
    expect(anchor.style.top).toBe('34px');
  });

  it('defaultOpen opens without a pointer and Escape reports the close', () => {
    const onOpenChange = vi.fn();
    render(
      <Menu items={items} trigger="contextmenu" defaultOpen onOpenChange={onOpenChange}>
        <p>Area</p>
      </Menu>
    );
    expect(menu()).toBeTruthy();
    fireEvent.keyDown(menu()!, { key: 'Escape' });
    expect(menu()).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('ContextMenu forwards className, style and rest to the area', () => {
    const { container } = render(
      <ContextMenu
        items={items}
        className="custom-area"
        style={{ maxWidth: 240 }}
        data-testid="area"
      >
        <p>Area</p>
      </ContextMenu>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('custom-area');
    expect(root.className).toContain('fkc-context-menu');
    expect(root.style.maxWidth).toBe('240px');
    expect(root.getAttribute('data-testid')).toBe('area');
  });

  it('user selection is disabled only while a long-press is pending', () => {
    vi.useFakeTimers();
    const { container } = render(
      <ContextMenu items={items}>
        <p>Area</p>
      </ContextMenu>
    );
    const root = container.firstElementChild as HTMLElement;
    fireEvent.pointerDown(screen.getByText('Area'), {
      pointerType: 'touch',
      clientX: 4,
      clientY: 6
    });
    expect(root.hasAttribute('data-fkc-long-press')).toBe(true);
    act(() => vi.advanceTimersByTime(500));
    expect(root.hasAttribute('data-fkc-long-press')).toBe(false);
    expect(menu()).toBeTruthy();
  });
});

describe('ContextMenu — audit fixes', () => {
  it('a nested ContextMenu opens only the inner menu', () => {
    const outer: MenuItem[] = [{ id: 'outer', label: 'Outer action', onSelect: vi.fn() }];
    const inner: MenuItem[] = [{ id: 'inner', label: 'Inner action', onSelect: vi.fn() }];
    render(
      <ContextMenu items={outer}>
        <ContextMenu items={inner}>
          <p>Deep</p>
        </ContextMenu>
      </ContextMenu>
    );
    fireContextMenu(screen.getByText('Deep'));
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(screen.queryByText('Inner action')).toBeTruthy();
    expect(screen.queryByText('Outer action')).toBeNull();
  });

  it('the click that ends a long press does not reach the control under the menu', () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    render(
      <ContextMenu items={items}>
        <button onClick={onClick}>Under</button>
      </ContextMenu>
    );
    const button = screen.getByText('Under');
    fireEvent.pointerDown(button, { pointerType: 'touch', clientX: 5, clientY: 5 });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(menu()).toBeTruthy();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Shift+F10 on a wrapper with no focused child anchors to the first child box', () => {
    const { container } = render(
      <ContextMenu items={items}>
        <p>Static</p>
      </ContextMenu>
    );
    const child = screen.getByText('Static');
    child.getBoundingClientRect = () => ({ left: 30, bottom: 70, top: 50, right: 90, width: 60, height: 20, x: 30, y: 50, toJSON() {} }) as DOMRect;
    fireEvent.keyDown(container.firstElementChild!, { key: 'F10', shiftKey: true });
    const anchor = container.querySelector('.fkc-context-menu__anchor') as HTMLElement;
    expect(anchor.style.left).toBe('30px');
    expect(anchor.style.top).toBe('70px');
  });

  it('closes an open menu when disabled turns on', () => {
    const { rerender } = render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    fireContextMenu(screen.getByText('Target'));
    expect(menu()).toBeTruthy();
    rerender(
      <ContextMenu items={items} disabled>
        <p>Target</p>
      </ContextMenu>
    );
    expect(menu()).toBeNull();
  });

  it('returns focus to the control that had it before the menu opened', () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    render(
      <ContextMenu items={items}>
        <p>Plain</p>
      </ContextMenu>
    );
    fireContextMenu(screen.getByText('Plain'));
    fireEvent.keyDown(menu()!, { key: 'Escape' });
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('with nothing focused before opening, closing leaves focus alone instead of calling body.focus()', () => {
    (document.activeElement as HTMLElement | null)?.blur();
    const spy = vi.spyOn(document.body, 'focus');
    render(
      <ContextMenu items={items}>
        <p>Plain</p>
      </ContextMenu>
    );
    fireContextMenu(screen.getByText('Plain'));
    fireEvent.keyDown(menu()!, { key: 'Escape' });
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('keeps the anchor size in CSS and the wrapper box-less only through one rule', () => {
    const { container } = render(
      <ContextMenu items={items}>
        <p>Target</p>
      </ContextMenu>
    );
    fireContextMenu(screen.getByText('Target'), { clientX: 1, clientY: 2 });
    const anchor = container.querySelector('.fkc-context-menu__anchor') as HTMLElement;
    expect(anchor.style.width).toBe('');
    expect(anchor.style.position).toBe('');
  });
});

describe('ContextMenu — customization contract', () => {
  it('fills disabled from components.defaults.ContextMenu', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { ContextMenu: { disabled: true } } } }}>
        <ContextMenu items={items}><p>Target</p></ContextMenu>
      </ForgeKCProvider>
    );
    fireContextMenu(screen.getByText('Target'));
    expect(menu()).toBeNull();
    expect(container.querySelector('[data-fkc-trigger="contextmenu"]')).toBeTruthy();
  });

  it('puts classNames.anchor on the anchor', () => {
    const { container } = render(
      <ContextMenu items={items} classNames={{ anchor: 'app-anchor' }}><p>Target</p></ContextMenu>
    );
    fireContextMenu(screen.getByText('Target'));
    expect((container.querySelector('.fkc-context-menu__anchor') as HTMLElement).className).toContain('app-anchor');
  });

  it('unstyled removes the fkc-* classes but keeps data-* attributes', () => {
    const { container } = render(
      <ContextMenu items={items} unstyled className="app-context"><p>Target</p></ContextMenu>
    );
    const root = container.querySelector('[data-fkc-trigger]') as HTMLElement;
    expect(root.className).toBe('app-context');
    expect(container.querySelector('.fkc-context-menu')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(
      <ContextMenu items={items} style={{ marginTop: 4 }}><p>Target</p></ContextMenu>
    );
    expect((container.querySelector('[data-fkc-trigger]') as HTMLElement).style.marginTop).toBe('4px');
  });
});
