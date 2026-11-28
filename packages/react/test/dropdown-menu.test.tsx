/** Spec tests — DropdownMenu customization contract. */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { DropdownMenu, ForgeKCProvider, type MenuItem } from '../src';

afterEach(cleanup);

const items: MenuItem[] = [{ id: 'edit', label: 'Edit', onSelect: () => {} }];
const trigger = <button type="button">Open</button>;
const root = () => screen.getByRole('button', { name: 'Open' }).parentElement as HTMLElement;

describe('DropdownMenu — customization contract', () => {
  it('fills placement from components.defaults.DropdownMenu', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { DropdownMenu: { placement: 'bottom-end' } } } }}>
        <DropdownMenu items={items} trigger={trigger} />
      </ForgeKCProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(document.querySelector('[role="menu"]')!.getAttribute('data-fkc-placement')).toBe('bottom-end');
  });

  it('puts classNames.trigger on the trigger', () => {
    render(<DropdownMenu items={items} trigger={trigger} classNames={{ trigger: 'app-trigger' }} />);
    expect(screen.getByRole('button', { name: 'Open' }).className).toContain('app-trigger');
  });

  it('unstyled removes the fkc-* classes but keeps data-* attributes', () => {
    const { container } = render(
      <DropdownMenu items={items} trigger={trigger} unstyled className="app-menu" />
    );
    expect(container.querySelector('.fkc-dropdown-menu')).toBeNull();
    expect(container.querySelector('.fkc-menu-trigger')).toBeNull();
    expect(root().className).toBe('app-menu');
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(root().hasAttribute('data-fkc-open')).toBe(true);
  });

  it('puts style on the root', () => {
    render(<DropdownMenu items={items} trigger={trigger} style={{ marginTop: 4 }} />);
    expect(root().style.marginTop).toBe('4px');
  });
});
