/**
 * Spec tests — SplitButton (spec/components/SplitButton.md; contract: src/SplitButton/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, SplitButton, type SplitButtonItem } from '../src';

afterEach(cleanup);

const items = (): SplitButtonItem[] => [
  { id: 'draft', label: 'Save as draft', onSelect: vi.fn() },
  { id: 'copy', label: 'Save a copy', onSelect: vi.fn(), disabled: true }
];

const action = () => screen.getByRole('button', { name: 'Save' });
const menuButton = () => screen.getByRole('button', { name: 'More actions' });
const menu = () => screen.getByRole('menu');

describe('SplitButton — structure (spec behaviour 1)', () => {
  it('renders a ButtonGroup with the action button and a menu button', () => {
    const { container } = render(<SplitButton label="Save" items={items()} />);
    const group = container.querySelector('.fkc-button-group.fkc-split-button') as HTMLElement;

    expect(group.tagName).toBe('DIV');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('data-fkc-size')).toBe('md');
    expect(group.querySelectorAll('button')).toHaveLength(2);

    expect(action().className).toContain('fkc-split-button__action');

    const trigger = menuButton();
    expect(trigger.getAttribute('type')).toBe('button');
    expect(trigger.className).toContain('fkc-split-button__menu-button');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(menu()).toBeTruthy();
  });
});

describe('SplitButton — opening and closing (spec behaviour 2)', () => {
  it('ArrowDown on the action opens the menu with the first item focused', () => {
    render(<SplitButton label="Save" items={items()} />);
    fireEvent.keyDown(action(), { key: 'ArrowDown' });

    expect(menu()).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Save as draft' }));
  });

  it('Alt+ArrowDown on the action also opens the menu on the first item', () => {
    render(<SplitButton label="Save" items={items()} />);
    fireEvent.keyDown(action(), { key: 'ArrowDown', altKey: true });

    expect(menu()).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Save as draft' }));
  });

  it('Escape closes the menu and returns focus to the menu button', () => {
    render(<SplitButton label="Save" items={items()} />);
    fireEvent.click(menuButton());
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Save as draft' }), { key: 'Escape' });

    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(menuButton());
  });
});

describe('SplitButton — item selection (spec behaviour 3)', () => {
  it('selecting an item calls onSelect and closes the menu', () => {
    const list = items();
    const onSelect = list[0]!.onSelect;
    render(<SplitButton label="Save" items={list} />);
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByRole('menuitem', { name: 'Save as draft' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('a disabled item cannot be selected and the menu stays open', () => {
    const list = items();
    const onSelect = list[1]!.onSelect;
    render(<SplitButton label="Save" items={list} />);
    fireEvent.click(menuButton());

    const disabled = screen.getByRole('menuitem', { name: 'Save a copy' });
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(disabled);

    expect(onSelect).not.toHaveBeenCalled();
    expect(menu()).toBeTruthy();
  });
});

describe('SplitButton — disabled (spec behaviour 4)', () => {
  it('disables both the action and the menu button', () => {
    render(<SplitButton label="Save" items={items()} disabled />);

    expect((action() as HTMLButtonElement).disabled).toBe(true);
    expect((menuButton() as HTMLButtonElement).disabled).toBe(true);

    fireEvent.keyDown(action(), { key: 'ArrowDown' });
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('SplitButton — audit BG4', () => {
  it('forwards className, style, ref and rest props to the group root', () => {
    const ref = { current: null as HTMLDivElement | null };
    const { container } = render(
      <SplitButton
        ref={ref}
        label="Save"
        items={items()}
        className="custom"
        style={{ order: 2 }}
        data-testid="split"
      />
    );
    const group = container.querySelector('.fkc-split-button') as HTMLElement;
    expect(group.className).toContain('custom');
    expect(group.style.order).toBe('2');
    expect(group.getAttribute('data-testid')).toBe('split');
    expect(ref.current).toBe(group);
  });

  it('supports defaultOpen and controlled open with onOpenChange', () => {
    const onOpenChange = vi.fn();
    const { unmount } = render(
      <SplitButton label="Save" items={items()} defaultOpen onOpenChange={onOpenChange} />
    );
    expect(menu()).toBeTruthy();
    fireEvent.click(menuButton());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('menu')).toBeNull();
    unmount();

    const onOpenChangeControlled = vi.fn();
    render(
      <SplitButton label="Save" items={items()} open={false} onOpenChange={onOpenChangeControlled} />
    );
    fireEvent.click(menuButton());
    expect(onOpenChangeControlled).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('SplitButton — audit fixes', () => {
  it('an empty items list opens no empty menu', () => {
    render(<SplitButton label="Save" items={[]} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Save' }), { key: 'ArrowDown' });
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });
});

describe('SplitButton — customization contract', () => {
  it('fills size from components.defaults.SplitButton', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { SplitButton: { size: 'lg' } } } }}>
        <SplitButton label="Save" items={items()} />
      </ForgeKCProvider>
    );
    expect((container.querySelector('.fkc-split-button') as HTMLElement).getAttribute('data-fkc-size')).toBe('lg');
  });

  it('puts classNames.caret on the caret', () => {
    const { container } = render(
      <SplitButton label="Save" items={items()} classNames={{ caret: 'app-caret' }} />
    );
    expect((container.querySelector('.fkc-split-button__caret') as HTMLElement).className).toBe('fkc-split-button__caret app-caret');
  });

  it('unstyled removes the fkc-split-button classes but keeps data-* and ARIA', () => {
    const { container } = render(
      <SplitButton label="Save" items={items()} unstyled className="app-split" />
    );
    const root = container.querySelector('[data-fkc-size]') as HTMLElement;
    expect(root.className).toBe('app-split');
    expect(root.getAttribute('role')).toBe('group');
    expect(container.querySelector('.fkc-split-button__caret')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(
      <SplitButton label="Save" items={items()} style={{ marginTop: 4 }} />
    );
    expect((container.querySelector('.fkc-split-button') as HTMLElement).style.marginTop).toBe('4px');
  });
});
