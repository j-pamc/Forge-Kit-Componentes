/**
 * Spec tests — Menubar (spec/components/Menubar.md; contract: src/Menubar/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import { ForgeKCProvider, Menubar } from '../src';

afterEach(cleanup);

const menus = [
  {
    id: 'file',
    label: 'File',
    items: [
      { id: 'new', label: 'New', onSelect: vi.fn() },
      { id: 'open', label: 'Open', onSelect: vi.fn() }
    ]
  },
  {
    id: 'edit',
    label: 'Edit',
    items: [{ id: 'undo', label: 'Undo', onSelect: vi.fn() }]
  },
  {
    id: 'view',
    label: 'View',
    items: [{ id: 'zoom', label: 'Zoom', onSelect: vi.fn() }]
  }
];

const trigger = (name: string) => screen.getByRole('menuitem', { name });
const menu = () => document.querySelector('[role="menu"]') as HTMLElement;
const menuItem = (name: string) => within(menu()).getByRole('menuitem', { name });

describe('Menubar — structure and roving tabindex (spec rule 1)', () => {
  it('root is a named menubar; items expose menu semantics and one tab stop', () => {
    render(<Menubar label="Application" menus={menus} />);
    const root = screen.getByRole('menubar');
    expect(root.getAttribute('aria-label')).toBe('Application');
    expect(root.getAttribute('data-fkc-size')).toBe('md');

    const items = screen.getAllByRole('menuitem');
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item.tagName).toBe('BUTTON');
      expect(item.getAttribute('aria-haspopup')).toBe('menu');
      expect(item.getAttribute('aria-expanded')).toBe('false');
    }
    expect(items[0]!.getAttribute('tabindex')).toBe('0');
    expect(items[1]!.getAttribute('tabindex')).toBe('-1');
    expect(items[2]!.getAttribute('tabindex')).toBe('-1');
  });

  it('size maps to data-fkc-size', () => {
    render(<Menubar label="Application" menus={menus} size="sm" />);
    expect(screen.getByRole('menubar').getAttribute('data-fkc-size')).toBe('sm');
  });
});

describe('Menubar — top-level keyboard (spec rule 2)', () => {
  it('ArrowRight/ArrowLeft move with a roving tabindex and are mirrored under RTL', () => {
    const { unmount } = render(<Menubar label="Application" menus={menus} />);
    const file = trigger('File');
    const edit = trigger('Edit');
    file.focus();
    fireEvent.keyDown(file, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(edit);
    expect(edit.getAttribute('tabindex')).toBe('0');
    expect(file.getAttribute('tabindex')).toBe('-1');
    fireEvent.keyDown(edit, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(file);
    unmount();

    render(
      <div dir="rtl">
        <Menubar label="Application" menus={menus} />
      </div>
    );
    const rtlFile = trigger('File');
    const rtlEdit = trigger('Edit');
    rtlFile.focus();
    fireEvent.keyDown(rtlFile, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(rtlEdit);
  });

  it('Home and End go to the first and last item', () => {
    render(<Menubar label="Application" menus={menus} />);
    const items = screen.getAllByRole('menuitem');
    items[1]!.focus();
    fireEvent.keyDown(items[1]!, { key: 'End' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(items[2]!, { key: 'Home' });
    expect(document.activeElement).toBe(items[0]);
  });

  it('ArrowDown, Enter and Space open with the first item focused', () => {
    const { unmount } = render(<Menubar label="Application" menus={menus} />);
    fireEvent.keyDown(trigger('File'), { key: 'ArrowDown' });
    expect(trigger('File').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(menuItem('New'));
    unmount();

    render(<Menubar label="Application" menus={menus} />);
    fireEvent.keyDown(trigger('File'), { key: 'Enter' });
    expect(document.activeElement).toBe(menuItem('New'));
    cleanup();

    render(<Menubar label="Application" menus={menus} />);
    fireEvent.keyDown(trigger('File'), { key: ' ' });
    expect(document.activeElement).toBe(menuItem('New'));
  });

  it('Escape closes and returns focus to the top-level item', () => {
    render(<Menubar label="Application" menus={menus} />);
    const file = trigger('File');
    fireEvent.keyDown(file, { key: 'ArrowDown' });
    fireEvent.keyDown(menuItem('New'), { key: 'Escape' });
    expect(menu()).toBeNull();
    expect(file.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(file);
  });

  it('arrows open the neighbour menu while one is open', () => {
    render(<Menubar label="Application" menus={menus} />);
    fireEvent.keyDown(trigger('File'), { key: 'ArrowDown' });
    fireEvent.keyDown(menuItem('New'), { key: 'ArrowRight' });
    expect(trigger('Edit').getAttribute('aria-expanded')).toBe('true');
    expect(trigger('File').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menuItem('Undo'));
  });
});

describe('Menubar — orientation', () => {
  it('horizontal is the default and is exposed on the root', () => {
    render(<Menubar label="Application" menus={menus} />);
    const bar = screen.getByRole('menubar');
    expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
    expect(bar.getAttribute('data-fkc-orientation')).toBe('horizontal');
  });

  it('vertical moves with ArrowDown/ArrowUp and opens with ArrowRight', () => {
    render(<Menubar label="Application" menus={menus} orientation="vertical" />);
    expect(screen.getByRole('menubar').getAttribute('aria-orientation')).toBe('vertical');
    const items = screen.getAllByRole('menuitem');
    items[0]!.focus();
    fireEvent.keyDown(items[0]!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(items[1]!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0]!, { key: 'ArrowRight' });
    expect(trigger('File').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(menuItem('New'));
  });
});

describe('Menubar — menus reuse Menu (spec rule 3)', () => {
  it('choosing an entry calls onSelect, closes and returns focus', () => {
    const onSelect = vi.fn();
    const local = [
      { id: 'file', label: 'File', items: [{ id: 'new', label: 'New', onSelect }] },
      { id: 'edit', label: 'Edit', items: [{ id: 'undo', label: 'Undo' }] }
    ];
    render(<Menubar label="Application" menus={local} />);
    const file = trigger('File');
    fireEvent.click(file);
    const item = menuItem('New');
    expect(item.className).toContain('fkc-menu__item');
    fireEvent.click(item);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(file);
  });

  it('Menu keyboard activation closes the menu too', () => {
    const onSelect = vi.fn();
    const local = [
      { id: 'file', label: 'File', items: [{ id: 'new', label: 'New', onSelect }] }
    ];
    render(<Menubar label="Application" menus={local} />);
    fireEvent.keyDown(trigger('File'), { key: 'ArrowDown' });
    fireEvent.keyDown(menuItem('New'), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
  });

  it('disabled entries stay announced and do not run', () => {
    const onSelect = vi.fn();
    const local = [
      {
        id: 'file',
        label: 'File',
        items: [{ id: 'new', label: 'New', disabled: true, onSelect }]
      }
    ];
    render(<Menubar label="Application" menus={local} />);
    fireEvent.click(trigger('File'));
    const item = menuItem('New');
    expect(item.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(item);
    expect(onSelect).not.toHaveBeenCalled();
    expect(menu()).toBeTruthy();
  });
});

describe('Menubar — hover and containment (spec rule 4)', () => {
  it('hovering another top-level item switches menus only after a 100ms intent delay', () => {
    vi.useFakeTimers();
    try {
      render(<Menubar label="Application" menus={menus} />);
      const file = trigger('File');
      const edit = trigger('Edit');
      fireEvent.click(file);
      expect(menuItem('New')).toBeTruthy();
      fireEvent.mouseEnter(edit);
      expect(edit.getAttribute('aria-expanded')).toBe('false');
      act(() => vi.advanceTimersByTime(99));
      expect(edit.getAttribute('aria-expanded')).toBe('false');
      act(() => vi.advanceTimersByTime(1));
      expect(edit.getAttribute('aria-expanded')).toBe('true');
      expect(file.getAttribute('aria-expanded')).toBe('false');
      expect(menuItem('Undo')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('leaving a trigger before the delay cancels the pending switch', () => {
    vi.useFakeTimers();
    try {
      render(<Menubar label="Application" menus={menus} />);
      fireEvent.click(trigger('File'));
      fireEvent.mouseEnter(trigger('Edit'));
      fireEvent.mouseLeave(trigger('Edit'));
      act(() => vi.advanceTimersByTime(200));
      expect(trigger('Edit').getAttribute('aria-expanded')).toBe('false');
      expect(menuItem('New')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('the bar keeps its own scroll container class', () => {
    render(<Menubar label="Application" menus={menus} />);
    expect(screen.getByRole('menubar').className).toContain('fkc-menubar');
  });
});

describe('Menubar — audit BG4', () => {
  it('renders shortcuts with the library Kbd', () => {
    render(
      <Menubar
        label="Application"
        menus={[
          {
            id: 'file',
            label: 'File',
            items: [{ id: 'new', label: 'New', shortcut: ['Mod', 'N'] }]
          }
        ]}
      />
    );
    fireEvent.click(trigger('File'));
    const kbd = document.querySelector('.fkc-menubar__shortcut kbd.fkc-kbd');
    expect(kbd).toBeTruthy();
    expect(kbd!.parentElement!.getAttribute('aria-hidden')).toBe('true');
    expect(kbd!.textContent).toMatch(/N$/);
  });

  it('reuses Menu item types for checkbox, radio and submenu entries', () => {
    const onChange = vi.fn();
    render(
      <Menubar
        label="Application"
        menus={[
          {
            id: 'view',
            label: 'View',
            items: [
              { id: 'grid', label: 'Grid', type: 'checkbox', checked: true, onChange },
              { id: 'compact', label: 'Compact', type: 'radio', checked: false, onChange },
              {
                id: 'sidebars',
                label: 'Sidebars',
                type: 'submenu',
                items: [{ id: 'left', label: 'Left' }]
              }
            ]
          }
        ]}
      />
    );
    fireEvent.click(trigger('View'));
    expect(within(menu()).getByRole('menuitemcheckbox', { name: 'Grid' }).getAttribute('aria-checked')).toBe('true');
    expect(within(menu()).getByRole('menuitemradio', { name: 'Compact' }).getAttribute('aria-checked')).toBe('false');
    const submenu = within(menu()).getByRole('menuitem', { name: 'Sidebars' });
    expect(submenu.getAttribute('aria-haspopup')).toBe('menu');
    fireEvent.click(submenu);
    expect(within(menu()).getByRole('menuitem', { name: 'Left' })).toBeTruthy();
  });
});

describe('Menubar — audit fixes', () => {
  it('keeps one roving tab stop when the list changes and closes a menu that was removed', () => {
    const { rerender } = render(<Menubar label="App" menus={menus} />);
    const first = screen.getAllByRole('menuitem')[0]!;
    fireEvent.click(first);
    expect(document.querySelector('[role="menu"]')).toBeTruthy();
    rerender(<Menubar label="App" menus={menus.slice(1)} />);
    expect(document.querySelector('[role="menu"]')).toBeNull();
    const stops = screen.getAllByRole('menuitem').filter((item) => item.getAttribute('tabindex') === '0');
    expect(stops).toHaveLength(1);
  });
});

describe('Menubar — responsive layout (RS1)', () => {
  it('a wide container keeps the full menubar', () => {
    render(<Menubar label="Application" menus={menus} />);
    expect(screen.getByRole('menubar')).toBeTruthy();
    expect(screen.getAllByRole('menuitem')).toHaveLength(menus.length);
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
    expect(document.querySelector('.fkc-menubar')!.hasAttribute('data-fkc-collapsed')).toBe(false);
  });

  it('a narrow container collapses into one button whose menus are submenus', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);

    render(<Menubar label="Application" menus={menus} />);
    expect(screen.queryByRole('menubar')).toBeNull();
    expect(document.querySelector('.fkc-menubar')!.hasAttribute('data-fkc-collapsed')).toBe(true);
    const button = screen.getByRole('button', { name: 'Menu' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-haspopup')).toBe('menu');

    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const opened = menu();
    expect(opened).toBeTruthy();
    expect(within(opened).getByRole('menuitem', { name: 'File' }).getAttribute('aria-haspopup')).toBe(
      'menu'
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
    vi.unstubAllGlobals();
  });
});

describe('Menubar — customization contract', () => {
  it('applies props from components.defaults.Menubar and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Menubar: { size: 'sm', orientation: 'vertical' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Menubar menus={menus} label="Main menu" />
      </ForgeKCProvider>
    );
    const root = screen.getByRole('menubar', { name: 'Main menu' });
    expect(root.getAttribute('data-fkc-size')).toBe('sm');
    expect(root.getAttribute('data-fkc-orientation')).toBe('vertical');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Menubar menus={menus} label="Main menu" size="md" orientation="horizontal" />
      </ForgeKCProvider>
    );
    const explicit = screen.getByRole('menubar', { name: 'Main menu' });
    expect(explicit.getAttribute('data-fkc-size')).toBe('md');
    expect(explicit.getAttribute('data-fkc-orientation')).toBe('horizontal');
  });

  it('puts classNames.root on the root and classNames.<part> on the parts', () => {
    render(
      <Menubar
        menus={menus}
        label="Main menu"
        className="root-class"
        classNames={{ root: 'named-root', item: 'item-class' }}
      />
    );
    const root = screen.getByRole('menubar', { name: 'Main menu' });
    expect(root.className).toBe('fkc-menubar named-root root-class');
    expect(trigger('File').className).toBe('fkc-menubar__item item-class');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(<Menubar unstyled className="app-menubar" menus={menus} label="Main menu" />);
    const root = screen.getByRole('menubar', { name: 'Main menu' });
    expect(root.className).toBe('app-menubar');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    expect(trigger('File').className).toBe('');
    expect(trigger('File').getAttribute('aria-haspopup')).toBe('menu');
    expect(document.querySelector('.fkc-menubar__item')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Menubar
        menus={menus}
        label="Main menu"
        data-testid="menubar-root"
        style={{ width: '12rem' }}
        styles={{ item: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('menubar-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect((trigger('File') as HTMLElement).style.color).toBe('red');
  });
});
