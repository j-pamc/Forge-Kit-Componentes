/**
 * Spec tests — Nav (spec/components/Nav.md; contract: src/Nav/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { ComponentPropsWithoutRef } from 'react';
import { ForgeKCProvider, Nav } from '../src';

afterEach(cleanup);

const items = [
  { id: 'home', label: 'Home', href: '#home', current: true },
  { id: 'docs', label: 'Docs', href: '#docs' },
  { id: 'run', label: 'Run', onSelect: () => {} }
];

describe('Nav — render and attributes (behaviour 1)', () => {
  it('nav with aria-label and a ul; href items are links and onSelect items are buttons', () => {
    render(<Nav label="Sections" items={items} />);
    const nav = screen.getByRole('navigation', { name: 'Sections' });
    expect(nav.tagName).toBe('NAV');
    expect(nav.querySelector('ul')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Home' }).tagName).toBe('A');
    expect(screen.getByRole('button', { name: 'Run' }).tagName).toBe('BUTTON');
  });

  it('the current item has aria-current=page', () => {
    render(<Nav label="Sections" items={items} />);
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Docs' }).getAttribute('aria-current')).toBeNull();
  });

  it('disabled items render as spans without href or button semantics', () => {
    render(
      <Nav
        label="Sections"
        items={[
          { id: 'home', label: 'Home', href: '#home', disabled: true },
          { id: 'run', label: 'Run', onSelect: () => {}, disabled: true }
        ]}
      />
    );
    const home = screen.getByText('Home');
    const run = screen.getByText('Run');
    expect(home.closest('a')).toBeNull();
    expect(run.closest('button')).toBeNull();
    for (const element of [home, run]) {
      expect(element.closest('span')!.getAttribute('aria-disabled')).toBe('true');
      expect(element.closest('span')!.getAttribute('tabindex')).toBe('-1');
    }
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('clicking a disabled item does nothing and has no href to navigate', () => {
    const onSelect = vi.fn();
    render(
      <Nav
        label="Sections"
        items={[{ id: 'home', label: 'Home', href: '#home', onSelect, disabled: true }]}
      />
    );
    const item = screen.getByText('Home').closest('span')!;
    fireEvent.click(item);
    expect(item.hasAttribute('href')).toBe(false);
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('Nav — plain navigation semantics (behaviour 2)', () => {
  it('keeps links in the normal tab order, with no tablist or tab roles', () => {
    render(<Nav label="Sections" items={items} />);
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('tab')).toBeNull();
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('tabindex')).toBeNull();
      expect(link.tabIndex).toBe(0);
    }
    expect(screen.getByRole('button', { name: 'Run' }).tabIndex).toBe(0);
  });
});

describe('Nav — orientation and variant (behaviour 3)', () => {
  it('sets data-fkc-orientation and data-fkc-variant with their defaults', () => {
    const { rerender } = render(<Nav label="Sections" items={items} />);
    const nav = screen.getByRole('navigation', { name: 'Sections' });
    expect(nav.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(nav.getAttribute('data-fkc-variant')).toBe('plain');

    rerender(<Nav label="Sections" items={items} orientation="vertical" variant="tabs" />);
    expect(nav.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(nav.getAttribute('data-fkc-variant')).toBe('tabs');

    rerender(<Nav label="Sections" items={items} variant="pills" />);
    expect(nav.getAttribute('data-fkc-variant')).toBe('pills');
  });

  it('a horizontal nav wraps or scrolls and never widens the page', () => {
    const css = readFileSync(
      path.resolve(process.cwd(), '../styles/src/components/nav.css'),
      'utf8'
    );
    expect(css).toContain('max-inline-size: 100%');
    expect(css).toContain('flex-wrap: wrap');
    expect(css).toContain('overflow-x: auto');
    expect(css).toContain('[data-fkc-orientation="horizontal"]');
    expect(css).not.toContain('width: 100vw');
  });
});

describe('Nav — label and linkComponent', () => {
  it('uses the nav.label registry text by default and the provider text when set', () => {
    const { unmount } = render(<Nav items={items} />);
    expect(screen.getByRole('navigation').getAttribute('aria-label')).toBe('Navigation');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'nav.label': 'Browse' }}>
        <Nav items={items} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('navigation').getAttribute('aria-label')).toBe('Browse');
  });

  it('renders links through linkComponent', () => {
    const RouterLink = ({ children, ...rest }: ComponentPropsWithoutRef<'a'>) => (
      <a data-router="true" {...rest}>
        {children}
      </a>
    );
    render(<Nav label="Sections" items={items} linkComponent={RouterLink} />);
    const link = screen.getByRole('link', { name: 'Home' });
    expect(link.getAttribute('data-router')).toBe('true');
    expect(link.getAttribute('href')).toBe('#home');
  });

  it('calls onSelect when a button item is activated', () => {
    const onSelect = vi.fn();
    render(<Nav label="Sections" items={[{ id: 'run', label: 'Run', onSelect }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe('Nav — audit fixes', () => {
  it('a caller aria-label names the landmark instead of the default text', async () => {
    const { render: r, cleanup: c } = await import('@testing-library/react');
    const { Nav } = await import('../src');
    const view = r(<Nav items={[{ id: 'a', label: 'A', href: '/a' }]} aria-label="Footer links" />);
    expect(view.container.querySelector('nav')!.getAttribute('aria-label')).toBe('Footer links');
    c();
  });

  it('accepts a ReactNode as the item label', () => {
    render(
      <Nav
        label="Sections"
        items={[
          {
            id: 'home',
            label: (
              <span>
                Home <strong>new</strong>
              </span>
            ),
            href: '#home'
          }
        ]}
      />
    );
    expect(screen.getByRole('link', { name: 'Home new' })).toBeTruthy();
  });
});

const manyItems = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'docs', label: 'Docs', href: '#docs' },
  { id: 'api', label: 'API', href: '#api' },
  { id: 'blog', label: 'Blog', href: '#blog' }
];

describe('Nav — responsive layout (RS1)', () => {
  it('a wide horizontal nav keeps every item and no overflow control', () => {
    render(<Nav label="Sections" items={manyItems} />);
    expect(screen.getAllByRole('link')).toHaveLength(manyItems.length);
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    expect(document.querySelector('.fkc-nav')!.hasAttribute('data-fkc-overflow')).toBe(false);
  });

  it('a narrow horizontal nav moves the items that do not fit into a menu', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      return this.tagName === 'LI' ? 60 : this.classList.contains('fkc-nav__more') ? 20 : 0;
    });

    render(<Nav label="Sections" items={manyItems} />);
    const more = screen.getByRole('button', { name: 'More' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(more.getAttribute('aria-haspopup')).toBe('menu');
    expect(document.querySelector('.fkc-nav')!.hasAttribute('data-fkc-overflow')).toBe(true);

    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    const menu = screen.getByRole('menu', { name: 'More' });
    expect(menu.querySelectorAll('[role="menuitem"]').length).toBeGreaterThan(0);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(more);
    vi.unstubAllGlobals();
  });

  it('a vertical nav never collapses', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(32);
    render(<Nav label="Sections" items={manyItems} orientation="vertical" />);
    expect(screen.getAllByRole('link')).toHaveLength(manyItems.length);
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('Nav — customization contract', () => {
  it('applies props from components.defaults.Nav and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Nav: { orientation: 'vertical', variant: 'pills' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Nav label="Sections" items={items} />
      </ForgeKCProvider>
    );
    const root = screen.getByRole('navigation', { name: 'Sections' });
    expect(root.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(root.getAttribute('data-fkc-variant')).toBe('pills');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Nav label="Sections" items={items} orientation="horizontal" variant="tabs" />
      </ForgeKCProvider>
    );
    const explicit = screen.getByRole('navigation', { name: 'Sections' });
    expect(explicit.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(explicit.getAttribute('data-fkc-variant')).toBe('tabs');
  });

  it('puts classNames.root on the root and classNames.<part> on the parts', () => {
    render(
      <Nav
        label="Sections"
        items={items}
        className="root-class"
        classNames={{ root: 'named-root', list: 'list-class', link: 'link-class' }}
      />
    );
    const root = screen.getByRole('navigation', { name: 'Sections' });
    expect(root.className).toBe('fkc-nav named-root root-class');
    expect((root.querySelector('ul') as HTMLElement).className).toBe('fkc-nav__list list-class');
    expect(screen.getByRole('link', { name: 'Home' }).className).toBe(
      'fkc-nav__link link-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(<Nav unstyled className="app-nav" label="Sections" items={items} />);
    const root = screen.getByRole('navigation', { name: 'Sections' });
    expect(root.className).toBe('app-nav');
    expect(root.hasAttribute('data-fkc-orientation')).toBe(true);
    expect(screen.getByRole('link', { name: 'Home' }).className).toBe('');
    expect(document.querySelector('.fkc-nav__list')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Nav
        label="Sections"
        items={items}
        data-testid="nav-root"
        style={{ width: '12rem' }}
        styles={{ link: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('nav-root') as HTMLElement;
    expect(root.tagName).toBe('NAV');
    expect(root.style.width).toBe('12rem');
    expect((screen.getByRole('link', { name: 'Home' }) as HTMLElement).style.color).toBe('red');
  });
});
