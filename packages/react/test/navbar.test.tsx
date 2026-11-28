import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { ForgeKCProvider, Navbar } from '../src';

afterEach(cleanup);

const items = [
  { id: 'home', label: 'Home', href: '/', current: true },
  { id: 'docs', label: 'Docs', href: '/docs' },
  {
    id: 'products',
    label: 'Products',
    children: [{ id: 'table', label: 'DataTable', href: '/table' }]
  }
];

describe('T8.3 — Navbar', () => {
  it('renders the brand, named nav, current item and one-level disclosure', () => {
    render(
      <Navbar
        brand="ForgeKC"
        items={items}
        actions={<button type="button">Action</button>}
        variant="floating"
        sticky
      />
    );

    const brand = screen.getByRole('link', { name: 'ForgeKC' });
    expect(brand.getAttribute('href')).toBe('/');
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(within(nav).getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe(
      'page'
    );
    expect(within(nav).getByText('Products')).toBeTruthy();
    expect(within(nav).getByRole('link', { name: 'DataTable' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Action' })).toBeTruthy();

    const header = screen.getByRole('banner');
    expect(header.getAttribute('data-fkc-variant')).toBe('floating');
    expect(header.hasAttribute('data-fkc-sticky')).toBe(true);
  });

  it('renders an onSelect item as a button', () => {
    const onSelect = vi.fn();
    render(<Navbar items={[{ id: 'open', label: 'Open', onSelect }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('opens the mobile Drawer and closes it after a selection', () => {
    render(<Navbar brand="ForgeKC" items={items} />);
    const menu = screen.getByRole('button', { name: 'Menu' });
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(menu);
    expect(menu.getAttribute('aria-expanded')).toBe('true');

    const drawer = screen.getByRole('dialog', { name: 'Main navigation' });
    fireEvent.click(within(drawer).getByRole('link', { name: 'Docs' }));
    expect(menu.getAttribute('aria-expanded')).toBe('false');
  });

  it('omits the nav and menu when there are no items', () => {
    render(<Navbar brand="ForgeKC" />);
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
    expect(screen.getByRole('banner')).toBeTruthy();
  });

  it('mounts the drawer copy of the links only below the breakpoint', () => {
    const original = window.matchMedia;
    const stub = (matches: boolean) => {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches,
          media: query,
          onchange: null,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          addListener: vi.fn(),
          removeListener: vi.fn(),
          dispatchEvent: vi.fn()
        }))
      });
    };

    stub(false);
    const desktop = render(<Navbar brand="ForgeKC" items={items} />);
    expect(desktop.container.querySelector('dialog')).toBeNull();
    cleanup();

    stub(true);
    const mobile = render(<Navbar brand="ForgeKC" items={items} />);
    expect(mobile.container.querySelector('dialog')).not.toBeNull();
    cleanup();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: original
    });
  });

  it('css declares the mobile menu rule once in the breakpoint block', () => {
    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'navbar.css'),
      'utf8'
    );
    expect(css.match(/\.fkc-navbar__menu\s*\{/g)).toHaveLength(2);
  });
});

function stubViewport(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn()
    }))
  });
}

const wideItems = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'docs', label: 'Docs', href: '/docs' },
  { id: 'pricing', label: 'Pricing', href: '/pricing' },
  { id: 'blog', label: 'Blog', href: '/blog' },
  { id: 'about', label: 'About', href: '/about' }
];

describe('Navbar — responsive layout (RS1)', () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia
    });
    vi.unstubAllGlobals();
  });

  it('mobile puts the links and actions in a drawer behind a menu button', () => {
    stubViewport(true);
    render(<Navbar brand="ForgeKC" items={items} actions={<button type="button">Sign in</button>} />);
    const menu = screen.getByRole('button', { name: 'Menu' });
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(menu);
    const drawer = screen.getByRole('dialog', { name: 'Main navigation' });
    expect(within(drawer).getByRole('link', { name: 'Docs' })).toBeTruthy();
    expect(within(drawer).getByRole('button', { name: 'Sign in' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menu.getAttribute('aria-expanded')).toBe('false');
  });

  it('wide keeps every link inline and mounts no drawer', () => {
    stubViewport(false);
    render(<Navbar brand="ForgeKC" items={wideItems} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    // The menu trigger stays in the DOM for keyboard users; CSS hides it on wide screens.
    const menuButton = screen.getByRole('button', { name: 'Menu' });
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    for (const item of wideItems) {
      expect(screen.getByRole('link', { name: item.label })).toBeTruthy();
    }
  });

  it('measures overflow and exposes a menu role with aria-expanded on narrow containers', () => {
    stubViewport(false);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      return this.classList.contains('fkc-navbar__nav') ? 100 : 1024;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      return this.tagName === 'LI' ? 60 : this.classList.contains('fkc-navbar__more') ? 20 : 0;
    });

    render(<Navbar brand="ForgeKC" items={wideItems} />);
    const more = screen.getByRole('button', { name: 'More' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(more.getAttribute('aria-haspopup')).toBe('menu');
    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    const menu = screen.getByRole('menu', { name: 'More' });
    expect(within(menu).getAllByRole('menuitem').length).toBeGreaterThan(0);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(more);
  });
});

describe('Navbar — customization contract', () => {
  it('applies props from components.defaults.Navbar and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Navbar: { variant: 'floating', sticky: true } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Navbar items={items} />
      </ForgeKCProvider>
    );
    const root = screen.getByRole('banner');
    expect(root.getAttribute('data-fkc-variant')).toBe('floating');
    expect(root.hasAttribute('data-fkc-sticky')).toBe(true);
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Navbar items={items} variant="transparent" sticky={false} />
      </ForgeKCProvider>
    );
    const explicit = screen.getByRole('banner');
    expect(explicit.getAttribute('data-fkc-variant')).toBe('transparent');
    expect(explicit.hasAttribute('data-fkc-sticky')).toBe(false);
  });

  it('puts classNames.root on the root and classNames.<part> on the parts', () => {
    render(
      <Navbar
        brand="ForgeKC"
        items={items}
        className="root-class"
        classNames={{ root: 'named-root', brand: 'brand-class', link: 'link-class' }}
      />
    );
    const root = screen.getByRole('banner');
    expect(root.className).toBe('fkc-navbar named-root root-class');
    expect(screen.getByRole('link', { name: 'ForgeKC' }).className).toBe(
      'fkc-navbar__brand brand-class'
    );
    expect(screen.getAllByRole('link', { name: 'Home' })[0]!.className).toBe(
      'fkc-navbar__link link-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(<Navbar unstyled className="app-navbar" brand="ForgeKC" items={items} />);
    const root = screen.getByRole('banner');
    expect(root.className).toBe('app-navbar');
    expect(root.hasAttribute('data-fkc-variant')).toBe(true);
    expect(screen.getByRole('link', { name: 'ForgeKC' }).className).toBe('');
    expect(document.querySelector('.fkc-navbar__brand')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Navbar
        brand="ForgeKC"
        items={items}
        data-testid="navbar-root"
        style={{ width: '30rem' }}
        styles={{ brand: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('navbar-root') as HTMLElement;
    expect(root.tagName).toBe('HEADER');
    expect(root.style.width).toBe('30rem');
    expect((screen.getByRole('link', { name: 'ForgeKC' }) as HTMLElement).style.color).toBe('red');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Navbar items={items} color="#111111" background="--brand-bg" />);
    const root = screen.getByRole('banner') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-navbar-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-navbar-bg')).toBe('var(--brand-bg)');
  });
});
