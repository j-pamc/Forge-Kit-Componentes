import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, within, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { AppShell, ForgeKCProvider, Navbar } from '../src';

const css = readFileSync(
  path.resolve(process.cwd(), '../styles/src/components/app-shell.css'),
  'utf8'
);

afterEach(cleanup);

describe('T8.2 — AppShell', () => {
  it('renders the header, sidebar, main and footer landmarks', () => {
    render(
      <AppShell
        header={<span>Header</span>}
        sidebar={<span>Sidebar</span>}
        footer={<span>Footer</span>}
      >
        <p>Content</p>
      </AppShell>
    );

    expect(screen.getByRole('banner').textContent).toBe('Header');
    expect(screen.getByRole('complementary').textContent).toBe('Sidebar');
    expect(screen.getByRole('main').textContent).toBe('Content');
    expect(screen.getByRole('contentinfo').textContent).toBe('Footer');
    expect(screen.getByRole('main').id).toBe('main');
    expect(document.querySelector('.fkc-app-shell')!.hasAttribute('data-fkc-sidebar')).toBe(true);
  });

  it('omits optional landmarks and keeps main always present', () => {
    render(<AppShell>Content</AppShell>);
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryByRole('contentinfo')).toBeNull();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(document.querySelector('.fkc-app-shell')!.hasAttribute('data-fkc-sidebar')).toBe(false);
    expect(document.querySelector('.fkc-app-shell')!.hasAttribute('data-fkc-sticky')).toBe(false);
  });

  it('marks a sticky header on request', () => {
    render(
      <AppShell stickyHeader header={<span>Header</span>}>
        Content
      </AppShell>
    );
    expect(document.querySelector('.fkc-app-shell')!.hasAttribute('data-fkc-sticky')).toBe(true);
  });

  it('defaults to document scrolling and keeps the framed layout opt-in', () => {
    const { rerender } = render(<AppShell>Content</AppShell>);
    expect(document.querySelector('.fkc-app-shell')!.getAttribute('data-fkc-layout')).toBe(
      'scroll'
    );
    rerender(<AppShell layout="fixed">Content</AppShell>);
    expect(document.querySelector('.fkc-app-shell')!.getAttribute('data-fkc-layout')).toBe(
      'fixed'
    );
  });

  it('css: default flow scrolls the page, pins the header/sidebar and leaves main in flow', () => {
    const rootBlock = css.slice(css.indexOf('.fkc-app-shell {'), css.indexOf('}', css.indexOf('.fkc-app-shell {')));
    expect(rootBlock).not.toMatch(/(^|\s)block-size: 100dvh/);
    expect(css).toContain('.fkc-app-shell:not([data-fkc-layout="fixed"]) .fkc-app-shell__header');
    expect(css).toContain('.fkc-app-shell:not([data-fkc-layout="fixed"]) .fkc-app-shell__sidebar');
    expect(css).toContain('position: sticky');
    expect(css).toContain('max-block-size: 100dvh');
    expect(css).toContain('.fkc-app-shell[data-fkc-layout="fixed"]');
    expect(css).toContain('overflow: auto;');
  });

  it('renders the default skip link first and points it at the main id', () => {
    const { container } = render(<AppShell mainId="content">Content</AppShell>);
    const skip = container.querySelector<HTMLAnchorElement>('.fkc-app-shell__skip')!;
    expect(skip).toBeTruthy();
    expect(container.firstElementChild!.firstElementChild).toBe(skip);
    expect(skip.getAttribute('href')).toBe('#content');
    expect(skip.textContent).toBe('Skip to content');
    expect(screen.getByRole('main').id).toBe('content');
  });

  it('supports custom skip links, hides them when empty and receives focus', () => {
    const { container, rerender } = render(
      <AppShell skipLinks={[{ href: '#results', label: 'Skip to results' }]}>Content</AppShell>
    );
    const skip = screen.getByRole('link', { name: 'Skip to results' });
    skip.focus();
    expect(document.activeElement).toBe(skip);
    expect(skip.getAttribute('href')).toBe('#results');

    rerender(<AppShell skipLinks={[]}>Content</AppShell>);
    expect(container.querySelector('.fkc-app-shell__skip')).toBeNull();
  });

  it('keeps the skip link as the first tab stop before the frame content', () => {
    const { container } = render(
      <AppShell header={<button type="button">Menu</button>}>Content</AppShell>
    );
    const skip = container.querySelector<HTMLAnchorElement>('.fkc-app-shell__skip')!;
    skip.focus();
    expect(document.activeElement).toBe(skip);
  });

  it('keeps the header as its own banner landmark when a navbar is also present', () => {
    const { container } = render(
      <AppShell navbar={<Navbar brand="ForgeKC" />} header={<span>Header</span>}>
        Content
      </AppShell>
    );

    expect(container.querySelectorAll('header')).toHaveLength(2);
    expect(screen.getAllByRole('banner')).toHaveLength(2);
    expect(container.querySelector('.fkc-app-shell__header')!.tagName).toBe('DIV');
    expect(screen.getByText('Header').closest('header')).not.toBeNull();
  });

  it('keeps the header prop in a banner landmark when there is no navbar', () => {
    render(<AppShell header={<span>Header</span>}>Content</AppShell>);
    expect(screen.getByRole('banner').tagName).toBe('HEADER');
  });

  it('forwards native attributes such as dir, lang and data-testid to the root', () => {
    render(
      <AppShell dir="rtl" lang="pt-AO" data-testid="shell">
        Content
      </AppShell>
    );

    const root = screen.getByTestId('shell');
    expect(root).toBe(document.querySelector('.fkc-app-shell'));
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(root.getAttribute('lang')).toBe('pt-AO');
  });

  it('gives the complementary landmarks distinct accessible names', () => {
    render(
      <AppShell sidebar={<span>Sidebar</span>} aside={<span>Related</span>}>
        Content
      </AppShell>
    );

    expect(screen.getByRole('complementary', { name: 'Sidebar' })).toBeTruthy();
    expect(screen.getByRole('complementary', { name: 'Related content' })).toBeTruthy();
  });

  it('keeps a visible focus ring on the main landmark', () => {
    expect(css).not.toContain('.fkc-app-shell__main:focus {');
    expect(css).toContain('.fkc-app-shell__main:focus-visible');
    expect(css).toContain('outline: var(--fkc-stroke-2) solid var(--fkc-color-focus);');
  });

  it('draws panel borders and rings with stroke tokens instead of literal pixels', () => {
    expect(css).not.toMatch(/\b[12]px\b/);
    expect(css).toContain(
      'border-block-end: var(--fkc-stroke-1) solid var(--fkc-app-shell-border, var(--_border));'
    );
    expect(css).toContain(
      'border-inline-end: var(--fkc-stroke-1) solid var(--fkc-app-shell-border, var(--_border));'
    );
    expect(css).toContain(
      'border-inline-start: var(--fkc-stroke-1) solid var(--fkc-app-shell-border, var(--_border));'
    );
  });

  it('keeps panel borders and the skip link ring in forced-colors mode', () => {
    expect(css).toContain('@media (forced-colors: active)');
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('border-color: CanvasText;');
    expect(forced).toContain('.fkc-app-shell__skip:focus-visible');
    expect(forced).toContain('outline: var(--fkc-stroke-2) solid Highlight;');
  });
});

/** Viewport breakpoints are the shell's signal; stub matchMedia to cross them. */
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

describe('AppShell — responsive layout (RS1)', () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia
    });
    window.history.replaceState({}, '', '/');
  });

  it('mobile turns the sidebar into a drawer behind a toggle with aria-expanded', () => {
    stubViewport(true);
    render(
      <AppShell header={<span>Top bar</span>} sidebar={<button type="button">Side link</button>}>
        Content
      </AppShell>
    );

    const root = document.querySelector('.fkc-app-shell')!;
    expect(root.hasAttribute('data-fkc-drawer')).toBe(true);
    expect(screen.queryByRole('complementary')).toBeNull();

    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBeTruthy();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    const drawer = screen.getByRole('dialog', { name: 'Sidebar' });
    expect(within(drawer).getByRole('button', { name: 'Side link' })).toBeTruthy();
    expect(drawer.getAttribute('aria-modal')).toBe('true');
  });

  it('mobile closes the drawer on Escape and returns focus to the toggle', () => {
    vi.useFakeTimers();
    try {
      stubViewport(true);
      render(<AppShell sidebar={<span>Sidebar</span>}>Content</AppShell>);
      const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
      fireEvent.click(toggle);
      expect(screen.getByRole('dialog')).toBeTruthy();

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      act(() => vi.advanceTimersByTime(300));
      expect(document.activeElement).toBe(toggle);
    } finally {
      vi.useRealTimers();
    }
  });

  it('tablet keeps an inline sidebar that the rail CSS can expand on hover or focus', () => {
    stubViewport(false);
    render(<AppShell sidebar={<span>Sidebar</span>}>Content</AppShell>);
    expect(document.querySelector('.fkc-app-shell')!.hasAttribute('data-fkc-drawer')).toBe(false);
    expect(screen.getByRole('complementary', { name: 'Sidebar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Toggle sidebar' })).toBeNull();

    const source = css;
    expect(source).toContain('@media (min-width: 48rem) and (max-width: 63.99rem)');
    expect(source).toContain('.fkc-app-shell__body:has(.fkc-sidebar:hover)');
    expect(source).toContain('.fkc-app-shell__body:has(.fkc-sidebar:focus-within)');
  });

  it('wide caps and centres the main column and keeps the aside', () => {
    stubViewport(false);
    render(
      <AppShell aside={<span>Related</span>} sidebar={<span>Sidebar</span>}>
        Content
      </AppShell>
    );
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('complementary', { name: 'Related content' })).toBeTruthy();
    expect(css).toContain('@media (min-width: 90rem)');
    expect(css).toContain('max-inline-size: var(--fkc-app-shell-content-max, var(--_content-max))');
    expect(css).toContain('margin-inline: auto');
  });

  it('restores the saved main scroll offset when the route changes', () => {
    const scrollTo = vi.fn();
    Object.defineProperty(window, 'scrollTo', { configurable: true, writable: true, value: scrollTo });
    stubViewport(false);
    const { rerender } = render(<AppShell>First page</AppShell>);
    const main = screen.getByRole('main');
    main.scrollTop = 120;
    fireEvent.scroll(main);

    window.history.pushState({}, '', '/second');
    rerender(<AppShell>Second page</AppShell>);
    expect(main.scrollTop).toBe(0);
    fireEvent.popState(window);

    window.history.pushState({}, '', '/');
    fireEvent.popState(window);
    expect(main.scrollTop).toBe(120);
  });
});

describe('AppShell — customization contract', () => {
  it('applies props from components.defaults.AppShell and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { AppShell: { layout: 'fixed', stickyHeader: true } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <AppShell>Content</AppShell>
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-app-shell') as HTMLElement;
    expect(root.getAttribute('data-fkc-layout')).toBe('fixed');
    expect(root.hasAttribute('data-fkc-sticky')).toBe(true);
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <AppShell layout="scroll" stickyHeader={false}>
          Content
        </AppShell>
      </ForgeKCProvider>
    );
    const explicit = document.querySelector('.fkc-app-shell') as HTMLElement;
    expect(explicit.getAttribute('data-fkc-layout')).toBe('scroll');
    expect(explicit.hasAttribute('data-fkc-sticky')).toBe(false);
  });

  it('puts classNames.root on the root and classNames.<part> on the parts', () => {
    render(
      <AppShell
        header={<span>Header</span>}
        className="root-class"
        classNames={{ root: 'named-root', header: 'header-class', main: 'main-class' }}
      >
        Content
      </AppShell>
    );
    const root = document.querySelector('.fkc-app-shell') as HTMLElement;
    expect(root.className).toBe('fkc-app-shell named-root root-class');
    expect((document.querySelector('.fkc-app-shell__header') as HTMLElement).className).toBe(
      'fkc-app-shell__header header-class'
    );
    expect((document.querySelector('.fkc-app-shell__main') as HTMLElement).className).toBe(
      'fkc-app-shell__main main-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and landmarks', () => {
    render(
      <AppShell unstyled className="app-shell" header={<span>Header</span>}>
        Content
      </AppShell>
    );
    const root = document.querySelector('div.app-shell') as HTMLElement;
    expect(root.className).toBe('app-shell');
    expect(root.hasAttribute('data-fkc-layout')).toBe(true);
    expect(screen.getByRole('main')).toBeTruthy();
    expect(document.querySelector('.fkc-app-shell__header')).toBeNull();
    expect(document.querySelector('.fkc-app-shell__main')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <AppShell
        data-testid="shell-root"
        style={{ width: '40rem' }}
        styles={{ main: { color: 'red' } }}
      >
        Content
      </AppShell>
    );
    const root = screen.getByTestId('shell-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('40rem');
    expect((document.querySelector('.fkc-app-shell__main') as HTMLElement).style.color).toBe('red');
  });

  it('feeds color and background into the component tokens', () => {
    render(
      <AppShell color="#111111" background="--brand-bg">
        Content
      </AppShell>
    );
    const root = document.querySelector('.fkc-app-shell') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-app-shell-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-app-shell-bg')).toBe('var(--brand-bg)');
  });
});
