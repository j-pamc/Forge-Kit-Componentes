import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRef } from 'react';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { Sidebar, ForgeKCProvider } from '../src';

afterEach(cleanup);

const groups = [
  {
    id: 'main',
    label: 'Main',
    items: [
      { id: 'home', label: 'Home', href: '/', current: true, icon: <span>H</span> },
      { id: 'projects', label: 'Projects', href: '/projects' }
    ]
  },
  {
    id: 'more',
    items: [{ id: 'settings', label: 'Settings', href: '/settings' }]
  }
];

const iconGroups = groups.map((group) => ({
  ...group,
  items: group.items.map((item) => ({ ...item, icon: <span>{item.label[0]}</span> }))
}));

describe('T8.3 — Sidebar', () => {
  it('collapses icon-less items too and shows their initial in a circle', () => {
    const onCollapsedChange = vi.fn();
    render(<Sidebar groups={groups} onCollapsedChange={onCollapsedChange} />);

    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
    expect(toggle).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Home' }).textContent).toContain('Home');

    fireEvent.click(toggle);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(document.querySelector('.fkc-sidebar')!.hasAttribute('data-fkc-collapsed')).toBe(true);
    expect(screen.getByRole('link', { name: 'Projects' }).querySelector('.fkc-sidebar__initial')?.textContent).toBe('P');
  });

  it('honours a controlled collapsed value when items have no icon', () => {
    render(<Sidebar groups={groups} collapsed />);

    expect(screen.getByRole('button', { name: 'Toggle sidebar' }).getAttribute('aria-expanded')).toBe(
      'false'
    );
    expect(document.querySelector('.fkc-sidebar')!.hasAttribute('data-fkc-collapsed')).toBe(true);
    expect(screen.getByRole('link', { name: 'Projects' }).querySelector('.fkc-sidebar__initial')).toBeTruthy();
  });

  it('renders named groups, current item and the footer', () => {
    render(<Sidebar title="Workspace" groups={groups} footer={<span>Footer</span>} />);
    const nav = screen.getByRole('navigation', { name: 'Sidebar navigation' });
    expect(within(nav).getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe(
      'page'
    );
    expect(within(nav).getByRole('link', { name: 'Projects' }).hasAttribute('aria-current')).toBe(
      false
    );
    expect(within(nav).getByRole('list', { name: 'Main' })).toBeTruthy();
    expect(screen.getByText('Workspace')).toBeTruthy();
    expect(screen.getByText('Footer')).toBeTruthy();
  });

  it('renders onSelect items as buttons', () => {
    const onSelect = vi.fn();
    render(<Sidebar items={[{ id: 'open', label: 'Open', onSelect }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('collapses in uncontrolled mode and reports the change', () => {
    const onCollapsedChange = vi.fn();
    render(<Sidebar groups={iconGroups} onCollapsedChange={onCollapsedChange} />);
    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.fkc-sidebar')!.hasAttribute('data-fkc-collapsed')).toBe(true);
  });

  it('follows a controlled collapsed value', () => {
    const onCollapsedChange = vi.fn();
    render(<Sidebar groups={iconGroups} collapsed onCollapsedChange={onCollapsedChange} />);
    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('toggles collapse with Mod+\\ but not inside an input', () => {
    const onCollapsedChange = vi.fn();
    render(
      <div>
        <input aria-label="Search" />
        <Sidebar groups={iconGroups} onCollapsedChange={onCollapsedChange} />
      </div>
    );
    fireEvent.keyDown(screen.getByLabelText('Search'), { key: '\\', ctrlKey: true });
    expect(onCollapsedChange).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: '\\', ctrlKey: true });
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
  });

  it('opens the mobile Drawer and closes it after selection', () => {
    render(<Sidebar groups={groups} />);
    const menu = screen.getByRole('button', { name: 'Navigation menu' });
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(menu);
    expect(menu.getAttribute('aria-expanded')).toBe('true');

    const drawer = screen.getByRole('dialog', { name: 'Sidebar navigation' });
    fireEvent.click(within(drawer).getByRole('link', { name: 'Projects' }));
    expect(menu.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Sidebar — audit fixes', () => {
  it('the collapse chevron is directional so it mirrors in right-to-left', () => {
    const { container } = render(<Sidebar groups={[{ id: 'g', items: [{ id: 'h', label: 'Home', href: '/', icon: <span>H</span> }] }]} />);
    expect(container.querySelector('.fkc-sidebar__toggle .fkc-icon--directional, button .fkc-icon--directional')).toBeTruthy();
  });

  it('renders one level of nested items with a chevron', () => {
    const { container } = render(
      <Sidebar
        items={[
          {
            id: 'projects',
            label: 'Projects',
            children: [
              { id: 'active', label: 'Active', href: '/active' },
              { id: 'archive', label: 'Archive', href: '/archive' }
            ]
          }
        ]}
      />
    );

    const nav = container.querySelector<HTMLElement>('.fkc-sidebar__nav')!;
    const summary = within(nav).getByText('Projects').closest('summary')!;
    expect(summary.className).toContain('fkc-sidebar__summary');
    expect(summary.querySelector('.fkc-sidebar__chevron')).toBeTruthy();
    expect(within(nav).getByRole('link', { name: 'Active' })).toBeTruthy();
    expect(within(nav).getByRole('link', { name: 'Archive' })).toBeTruthy();
    expect(nav.querySelectorAll('.fkc-sidebar__sublist')).toHaveLength(1);
  });

  it('renders a badge per item', () => {
    const { container } = render(
      <Sidebar items={[{ id: 'inbox', label: 'Inbox', href: '/inbox', badge: 7 }]} />
    );
    expect(container.querySelector('.fkc-sidebar__badge')?.textContent).toBe('7');
  });

  it('forwards ref, style and native attributes to the root element', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Sidebar
        ref={ref}
        items={[{ id: 'home', label: 'Home', href: '/' }]}
        className="app-sidebar"
        style={{ marginTop: 4 }}
        data-testid="sidebar-root"
      />
    );
    const root = screen.getByTestId('sidebar-root');
    expect(root).toBe(ref.current);
    expect(root.className).toContain('app-sidebar');
    expect(root.style.marginTop).toBe('4px');
  });
});

describe('Sidebar — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Sidebar: { title: 'From config' } } } }}>
        <Sidebar groups={groups} />
      </ForgeKCProvider>
    );
    expect(screen.getByText('From config').className).toContain('fkc-sidebar__title');
  });

  it('classNames.nav lands on the nav, style lands on the root, colour feeds its tokens', () => {
    const { container } = render(
      <Sidebar
        groups={groups}
        classNames={{ nav: 'my-nav' }}
        style={{ marginTop: 4 }}
        color="#111"
        background="#eee"
      />
    );
    const root = container.querySelector('.fkc-sidebar') as HTMLElement;
    expect(root.querySelector('.my-nav')).toBeTruthy();
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-sidebar-fg')).toBe('#111');
    expect(root.style.getPropertyValue('--fkc-sidebar-bg')).toBe('#eee');
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    const { container } = render(<Sidebar groups={groups} unstyled className="app-sidebar" />);
    const root = container.querySelector('.app-sidebar') as HTMLElement;
    expect(root.className.split(' ')).not.toContain('fkc-sidebar');
    expect(root.getAttribute('data-fkc-variant')).toBe('push');
    expect(root.querySelector('[aria-label="Sidebar navigation"]')).toBeTruthy();
  });
});
