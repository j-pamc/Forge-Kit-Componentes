/**
 * Spec tests — DropdownMenu and the Menu surface (spec/components/Menu.md)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRef } from 'react';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import { Menu, Button, ForgeKCProvider, type MenuItem } from '../src';

// The DropdownMenu wrapper is gone; these cases drive Menu in click mode.
const DropdownMenu = Menu;

afterEach(cleanup);

const items = (extra: Partial<Extract<MenuItem, { type?: 'action' }>> = {}): MenuItem[] => [
  { id: 'edit', label: 'Edit', onSelect: extra.onSelect ?? vi.fn() },
  { id: 'duplicate', label: 'Duplicate', disabled: true, onSelect: vi.fn() },
  { id: 'details', label: 'Details', onSelect: vi.fn() },
  { type: 'separator', id: 'sep1' },
  { id: 'delete', label: 'Delete', variant: 'danger', shortcut: 'Del', onSelect: vi.fn() }
];

const menu = () => document.querySelector('[role="menu"]') as HTMLElement;
const item = (name: string) => screen.getByRole('menuitem', { name });
const activeItem = () => menu().querySelector('.fkc-menu__item[tabindex="0"]') as HTMLElement;
const openByClick = () => fireEvent.click(screen.getByRole('button', { name: 'Actions' }));

describe('DropdownMenu — trigger and opening (spec rules 1-2)', () => {
  it('trigger has menu semantics; no menu while closed; click opens with the first item focused', () => {
    render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('[role="menu"]')).toBeNull();

    openByClick();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(menu().id);
    expect(menu().getAttribute('aria-labelledby')).toBe(trigger.id);
    expect(document.activeElement).toBe(item('Edit'));
    expect(activeItem().textContent).toBe('Edit');
  });

  it('ArrowDown opens on the first item, ArrowUp on the last', () => {
    const { unmount } = render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Actions' }), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item('Edit'));
    unmount();

    render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Actions' }), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(item('Delete'));
    expect(activeItem()).toBe(item('Delete'));
  });

  it('Enter and Space on the closed trigger open it', () => {
    const { unmount } = render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Actions' }), { key: 'Enter' });
    expect(document.querySelector('[role="menu"]')).toBeTruthy();
    unmount();

    render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Actions' }), { key: ' ' });
    expect(document.querySelector('[role="menu"]')).toBeTruthy();
  });
});

describe('DropdownMenu — keyboard engine (spec rules 2-4)', () => {
  it('arrows wrap and skip disabled items; Home/End jump', () => {
    render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    openByClick();
    fireEvent.keyDown(activeItem(), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item('Details')); // Duplicate is disabled
    fireEvent.keyDown(activeItem(), { key: 'ArrowDown' });
    fireEvent.keyDown(activeItem(), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item('Edit')); // wrapped past Delete
    fireEvent.keyDown(activeItem(), { key: 'Home' });
    expect(document.activeElement).toBe(item('Edit'));
    fireEvent.keyDown(activeItem(), { key: 'End' });
    expect(document.activeElement).toBe(item('Delete'));
  });

  it('typeahead jumps by prefix and skips disabled (P6)', () => {
    render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    openByClick();
    fireEvent.keyDown(activeItem(), { key: 'd' });
    expect(document.activeElement).toBe(item('Details')); // skips disabled Duplicate
    fireEvent.keyDown(activeItem(), { key: 'e' }); // buffer "de"
    expect(document.activeElement).toBe(item('Delete'));
  });

  it('Enter and Space activate an action: onSelect + close + focus back to the trigger', () => {
    const onSelect = vi.fn();
    render(
      <DropdownMenu
        items={items({ onSelect })}
        trigger={<Button>Actions</Button>}
        onOpenChange={vi.fn()}
      />
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });
    openByClick();
    fireEvent.keyDown(item('Edit'), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('edit');
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    openByClick();
    fireEvent.keyDown(item('Edit'), { key: ' ' });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it('Escape closes to the trigger; Tab closes without preventDefault; outside click closes', () => {
    const onOpenChange = vi.fn();
    render(
      <DropdownMenu items={items()} trigger={<Button>Actions</Button>} onOpenChange={onOpenChange} />
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });
    openByClick();
    fireEvent.keyDown(activeItem(), { key: 'Escape' });
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    openByClick();
    const notPrevented = fireEvent.keyDown(activeItem(), { key: 'Tab' });
    expect(notPrevented).toBe(true); // focus continues naturally (rule 6)
    expect(document.querySelector('[role="menu"]')).toBeNull();

    openByClick();
    fireEvent.pointerDown(document.body);
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });
});

describe('DropdownMenu — item types (spec rules 7-9)', () => {
  const mixed: MenuItem[] = [
    { id: 'a', label: 'Alpha', onSelect: vi.fn() },
    { type: 'checkbox', id: 'wrap', label: 'Wrap', checked: true, onChange: vi.fn() },
    { type: 'radio', id: 'r1', label: 'Row', checked: false, onChange: vi.fn() },
    { type: 'separator', id: 'sep' },
    { id: 'hidden-one', label: 'Secret', hidden: () => true, onSelect: vi.fn() },
    { id: 'off', label: 'Off', disabled: true, onSelect: vi.fn() },
    { type: 'submenu', id: 'more', label: 'More', items: [{ id: 'sub-a', label: 'Sub A', onSelect: vi.fn() }] }
  ];

  it('checkbox/radio semantics; Enter keeps the menu open', () => {
    const onChange = vi.fn();
    mixed[1] = { type: 'checkbox', id: 'wrap', label: 'Wrap', checked: true, onChange };
    render(<DropdownMenu items={mixed} trigger={<Button>Actions</Button>} />);
    openByClick();
    const checkbox = screen.getByRole('menuitemcheckbox', { name: 'Wrap' });
    expect(checkbox.getAttribute('aria-checked')).toBe('true');
    fireEvent.keyDown(checkbox, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(false);
    expect(document.querySelector('[role="menu"]')).toBeTruthy(); // stays open

    const radio = screen.getByRole('menuitemradio', { name: 'Row' });
    expect(radio.getAttribute('aria-checked')).toBe('false');
    fireEvent.keyDown(radio, { key: ' ' });
    expect(screen.getByRole('menuitemradio', { name: 'Row' })).toBeTruthy();
  });

  it('hidden items are gone, disabled items announce and never run, danger and shortcut render', () => {
    const offSelect = vi.fn();
    mixed[5] = { id: 'off', label: 'Off', disabled: true, onSelect: offSelect };
    render(<DropdownMenu items={mixed} trigger={<Button>Actions</Button>} />);
    openByClick();
    expect(screen.queryByText('Secret')).toBeNull();
    const off = screen.getByRole('menuitem', { name: 'Off' });
    expect(off.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(off);
    expect(offSelect).not.toHaveBeenCalled();
    expect(document.querySelector('[role="menu"]')).toBeTruthy(); // no activation

    expect(screen.getByRole('separator')).toBeTruthy();
    const danger = item('Alpha');
    expect(danger.getAttribute('data-fkc-variant')).toBeNull();
  });

  it('danger variant and shortcut render on the item', () => {
    render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    openByClick();
    const del = item('Delete');
    expect(del.getAttribute('data-fkc-variant')).toBe('danger');
    expect(del.querySelector('.fkc-menu__shortcut')!.textContent).toBe('Del');
    expect(del.querySelector('.fkc-menu__label')!.textContent).toBe('Delete');
  });
});

describe('DropdownMenu — submenu (spec rule 5)', () => {
  const withSub: MenuItem[] = [
    { id: 'edit', label: 'Edit', onSelect: vi.fn() },
    {
      type: 'submenu',
      id: 'share',
      label: 'Share',
      items: [
        { id: 'copy-link', label: 'Copy link', onSelect: vi.fn() },
        { id: 'email', label: 'Email', onSelect: vi.fn() }
      ]
    }
  ];

  it('ArrowRight opens the submenu, ArrowLeft closes it back to the parent item', () => {
    render(<DropdownMenu items={withSub} trigger={<Button>Actions</Button>} />);
    openByClick();
    const share = screen.getByRole('menuitem', { name: 'Share' });
    expect(share.getAttribute('aria-haspopup')).toBe('menu');
    expect(share.getAttribute('aria-expanded')).toBe('false');

    fireEvent.keyDown(share, { key: 'ArrowRight' });
    expect(share.getAttribute('aria-expanded')).toBe('true');
    const menus = document.querySelectorAll('[role="menu"]');
    expect(menus).toHaveLength(2);
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Copy link' }));

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Share' }));
  });

  it('Escape closes only the submenu first, then the whole menu', () => {
    render(<DropdownMenu items={withSub} trigger={<Button>Actions</Button>} />);
    openByClick();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Share' }), { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1); // submenu gone
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Share' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Actions' }));
  });

  it('activating a submenu item runs its onSelect and closes everything', () => {
    const onSelect = vi.fn();
    withSub[1] = {
      type: 'submenu',
      id: 'share',
      label: 'Share',
      items: [{ id: 'copy-link', label: 'Copy link', onSelect }]
    };
    render(<DropdownMenu items={withSub} trigger={<Button>Actions</Button>} />);
    openByClick();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Share' }), { key: 'ArrowRight' });
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Copy link' }), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('copy-link');
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Actions' }));
  });
});

describe('DropdownMenu — presence (T902)', () => {
  it('keeps the menu mounted with data-fkc-state="closing" before it unmounts', () => {
    vi.useFakeTimers();
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
      configurable: true,
      value: () => []
    });
    try {
      render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
      openByClick();
      expect(menu()).toBeTruthy();
      fireEvent.keyDown(activeItem(), { key: 'Escape' });

      const closing = document.querySelector('[data-fkc-state="closing"]') as HTMLElement;
      expect(closing).toBeTruthy();
      expect(closing.contains(menu())).toBe(true);
      act(() => vi.advanceTimersByTime(139));
      expect(menu()).toBeTruthy();
      act(() => vi.advanceTimersByTime(1));
      expect(menu()).toBeNull();
    } finally {
      delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
      vi.useRealTimers();
    }
  });
});

describe('Menu — click mode (merged DropdownMenu)', () => {
  it('an element trigger keeps the menu-button semantics and opens with the first item', () => {
    const onOpenChange = vi.fn();
    render(
      <Menu
        items={items()}
        trigger={<Button>Actions</Button>}
        onOpenChange={onOpenChange}
      />
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('[role="menu"]')).toBeNull();

    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(menu().id);
    expect(document.activeElement).toBe(item('Edit'));
  });

  it('defaultOpen starts open and the layer reports the close', () => {
    const onOpenChange = vi.fn();
    render(
      <Menu
        items={items()}
        trigger={<Button>Actions</Button>}
        defaultOpen
        onOpenChange={onOpenChange}
      />
    );
    expect(menu()).toBeTruthy();
    expect(document.activeElement).toBe(item('Edit'));
    fireEvent.keyDown(activeItem(), { key: 'Escape' });
    expect(menu()).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('open is controlled and onOpenChange reports every request', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Menu
        items={items()}
        trigger={<Button>Actions</Button>}
        open
        onOpenChange={onOpenChange}
      />
    );
    expect(menu()).toBeTruthy();
    fireEvent.keyDown(activeItem(), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(menu()).toBeTruthy(); // the owner decides

    rerender(
      <Menu
        items={items()}
        trigger={<Button>Actions</Button>}
        open={false}
        onOpenChange={onOpenChange}
      />
    );
    expect(menu()).toBeNull();
  });
});

describe('Menu — merged fixes (T1274)', () => {
  it('a submenu item shows a directional chevron', () => {
    render(
      <Menu
        items={[
          { id: 'edit', label: 'Edit', onSelect: vi.fn() },
          {
            type: 'submenu',
            id: 'share',
            label: 'Share',
            items: [{ id: 'copy', label: 'Copy link', onSelect: vi.fn() }]
          }
        ]}
        trigger={<Button>Actions</Button>}
      />
    );
    openByClick();
    const share = screen.getByRole('menuitem', { name: 'Share' });
    const chevron = share.querySelector('.fkc-menu__chevron');
    expect(chevron).toBeTruthy();
    expect(chevron!.classList.contains('fkc-icon')).toBe(true);
  });

  it('typeahead reads textValue when the label is a node', () => {
    const nodeItems: MenuItem[] = [
      { id: 'alpha', label: <span>Alpha</span>, textValue: 'Alpha', onSelect: vi.fn() },
      { id: 'delete', label: <strong>Delete</strong>, textValue: 'Delete', onSelect: vi.fn() },
      { id: 'no-text', label: <em>Unsearchable</em>, onSelect: vi.fn() }
    ];
    render(<Menu items={nodeItems} trigger={<Button>Actions</Button>} />);
    openByClick();
    fireEvent.keyDown(activeItem(), { key: 'd' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Delete' }));
    fireEvent.keyDown(activeItem(), { key: 'u' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Delete' })); // no textValue: no match
  });
});

describe('DropdownMenu — audit fixes', () => {
  it('an outside press closes the menu without pulling focus back to the trigger', () => {
    const field = document.createElement('input');
    document.body.appendChild(field);
    render(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} />);
    openByClick();
    field.focus();
    fireEvent.pointerDown(field);
    fireEvent.mouseDown(field);
    fireEvent.click(field);
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(field);
    field.remove();
  });

  it('calls the latest onOpenChange when the menu closes', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(
      <DropdownMenu items={items()} trigger={<Button>Actions</Button>} onOpenChange={first} />
    );
    openByClick();
    rerender(<DropdownMenu items={items()} trigger={<Button>Actions</Button>} onOpenChange={second} />);
    fireEvent.keyDown(activeItem(), { key: 'Escape' });
    expect(second).toHaveBeenLastCalledWith(false);
    expect(first).not.toHaveBeenCalledWith(false);
  });

  it('menu styles use tokens, a dynamic viewport cap and a forced-colors focus cue', () => {
    const dir = path.resolve(process.cwd(), '..', 'styles', 'src', 'components');
    const menu = readFileSync(path.join(dir, 'menu.css'), 'utf8');
    expect(menu).not.toMatch(/1px|60vh/);
    expect(menu).toContain('60dvh');
    expect(menu).toContain('@media (forced-colors: active)');
    expect(menu).toContain('.fkc-dropdown-menu[data-fkc-open]');
    expect(menu).toContain('.fkc-context-menu[data-fkc-open]');
    // The trigger ring is a focus cue, not an open-state decoration.
    expect(menu).toContain('.fkc-dropdown-menu__trigger:focus-visible');
    expect(menu).toContain('[data-fkc-long-press]');
  });
});

describe('Menu — customization contract', () => {
  it('applies initialFocus from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Menu: { initialFocus: 'last' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Menu items={items()} />
      </ForgeKCProvider>
    );
    expect(activeItem().textContent).toContain('Delete');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Menu items={items()} initialFocus="first" />
      </ForgeKCProvider>
    );
    expect(activeItem().textContent).toContain('Edit');
  });

  it('puts classNames.item and styles.item on every menu item', () => {
    render(
      <Menu
        items={items()}
        classNames={{ item: 'item-class' }}
        styles={{ item: { opacity: 0.5 } }}
      />
    );
    const menuItems = document.querySelectorAll<HTMLElement>('.fkc-menu__item');
    expect(menuItems.length).toBeGreaterThan(0);
    menuItems.forEach((element) => {
      expect(element.className).toContain('item-class');
      expect(element.style.opacity).toBe('0.5');
    });
  });

  it('unstyled removes the fkc-menu classes but keeps data attributes and ARIA', () => {
    render(<Menu unstyled className="app-menu" items={items()} />);
    const surface = menu();
    expect(surface.className).toBe('app-menu');
    expect(surface.getAttribute('role')).toBe('menu');
    expect(document.querySelector('.fkc-menu')).toBeNull();
    expect(document.querySelector('.fkc-menu__item')).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeTruthy();
  });

  it('puts style on the root, forwards root HTML attributes and feeds color tokens', () => {
    render(
      <Menu
        items={items()}
        style={{ marginTop: 4 }}
        id="actions"
        data-testid="actions"
        color="--brand-ink"
        background="#0b5fff"
      />
    );
    const surface = menu();
    expect(surface.style.marginTop).toBe('4px');
    expect(surface.id).toBe('actions');
    expect(surface.getAttribute('data-testid')).toBe('actions');
    expect(surface.style.getPropertyValue('--fkc-menu-fg')).toBe('var(--brand-ink)');
    expect(surface.style.getPropertyValue('--fkc-menu-bg')).toBe('#0b5fff');
  });
});

describe('Menu — surface ref', () => {
  it('forwards the menu surface element through ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Menu items={[{ id: 'edit', label: 'Edit' }]} ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current?.getAttribute('role')).toBe('menu');
  });
});
