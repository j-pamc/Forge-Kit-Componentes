/**
 * Spec tests — Breadcrumb (spec/components/Breadcrumb.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { Breadcrumb, ForgeKCProvider } from '../src';

afterEach(cleanup);

const items = [
  { label: 'Home', href: '/' },
  { label: 'Products', href: '/products' },
  { label: 'Tools', href: '/tools' },
  { label: 'Settings', href: '/settings' },
  { label: 'Profile', href: '/profile' }
];

const routes = [
  { path: '/docs', label: 'Documentation' },
  { path: '/docs/components', label: 'Components', href: '/library' }
];

const css = () =>
  readFileSync(
    path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'breadcrumb.css'),
    'utf8'
  );

describe('Breadcrumb (spec sections 2-4)', () => {
  it('renders a named nav with an ordered list and aria-current on the page', () => {
    const { container } = render(<Breadcrumb items={items.slice(0, 3)} />);
    const nav = container.querySelector('nav.breadcrumb, nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Breadcrumb');
    expect(container.querySelector('ol.fkc-breadcrumb__list')).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0]!.getAttribute('aria-current')).toBeNull();
    const current = container.querySelector('.fkc-breadcrumb__text[aria-current="page"]')!;
    expect(current.textContent).toBe('Tools');
    expect(screen.queryByRole('link', { name: 'Tools' })).toBeNull();
    // separators between items, none after the last
    const separators = container.querySelectorAll('.fkc-breadcrumb__separator');
    expect(separators).toHaveLength(2);
    expect(separators[separators.length - 1]!.closest('li')).not.toBe(
      current.closest('li')
    );
    expect(separators[0]!.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders buttons for items without href', () => {
    render(
      <Breadcrumb
        items={[
          { label: 'Home', href: '/' },
          { label: 'Section', onClick: vi.fn() },
          { label: 'Here' }
        ]}
      />
    );
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Section' })).toBeTruthy();
  });

  it('renders a crumb without href or onClick as current-page text, not a dead button', () => {
    const { container } = render(
      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Here' }]} />
    );
    const current = container.querySelector('.fkc-breadcrumb__text')!;
    expect(current.tagName).toBe('SPAN');
    expect(current.textContent).toBe('Here');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('button', { name: 'Here' })).toBeNull();
  });

  it('collapses at maxItems: first + expand + last two, middle hidden until expanded', () => {
    const { container } = render(<Breadcrumb items={items} maxItems={4} />);
    expect(container.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-collapsed')).toBe(
      true
    );
    expect(screen.getByRole('link', { name: 'Home' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Products' })).toBeNull(); // middle gone
    expect(screen.queryByRole('link', { name: 'Tools' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Settings' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Profile' })).toBeNull();
    expect(container.querySelector('.fkc-breadcrumb__text[aria-current="page"]')!.textContent).toBe(
      'Profile'
    );

    const expand = screen.getByRole('button');
    expect(expand.className).toContain('fkc-breadcrumb__expand');
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    expect(expand.textContent).toBe('…');
    fireEvent.click(expand);
    expect(expand.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'Products' })).toBeTruthy();
    expect(
      container.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-collapsed')
    ).toBe(false);
    expect(
      container.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-expanded')
    ).toBe(true);
  });

  it('maxItems defaults to 4 and only collapses longer trails', () => {
    const { container: longTrail } = render(<Breadcrumb items={items} />);
    expect(longTrail.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-collapsed')).toBe(
      true
    );
    expect(screen.getByRole('button', { name: 'Show path' })).toBeTruthy();
    cleanup();

    const { container: shortTrail } = render(<Breadcrumb items={items.slice(0, 4)} />);
    expect(shortTrail.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-collapsed')).toBe(
      false
    );
    expect(shortTrail.querySelector('.fkc-breadcrumb__expand')).toBeNull();
  });

  it('never collapses when maxItems is 0', () => {
    const { container } = render(<Breadcrumb items={items} maxItems={0} />);
    expect(screen.getAllByRole('link')).toHaveLength(4);
    expect(container.querySelector('.fkc-breadcrumb__expand')).toBeNull();
  });

  it('uses a directional chevron icon as the default separator', () => {
    const { container } = render(<Breadcrumb items={items.slice(0, 2)} />);
    const separator = container.querySelector('.fkc-breadcrumb__separator')!;
    expect(separator.getAttribute('aria-hidden')).toBe('true');
    const svg = separator.querySelector('svg')!;
    expect(svg.getAttribute('class')).toContain('fkc-icon--directional');
  });

  it('custom separator and label come from props/context', () => {
    const { container } = render(
      <Breadcrumb items={items.slice(0, 2)} separator="›" label="Trail" />
    );
    expect(container.querySelector('nav')!.getAttribute('aria-label')).toBe('Trail');
    expect(container.querySelector('.fkc-breadcrumb__separator')!.textContent).toBe('›');
  });
});

describe('Breadcrumb — pathname mode', () => {
  it('builds cumulative links, route labels and humanised unknown segments', () => {
    render(
      <Breadcrumb pathname="/docs/components/release_notes?tab=1#top" routes={routes} />
    );
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Documentation' }).getAttribute('href')).toBe(
      '/docs'
    );
    expect(screen.getByRole('link', { name: 'Components' }).getAttribute('href')).toBe(
      '/library'
    );
    const current = document.querySelector('.fkc-breadcrumb__text[aria-current="page"]')!;
    expect(current.textContent).toBe('Release Notes');
    expect(screen.queryByRole('link', { name: 'Release Notes' })).toBeNull();
  });

  it('normalises the path and can take a label map or a resolver', () => {
    const first = render(
      <Breadcrumb
        pathname="//docs//components/extra/?tab=1"
        routes={{ '/docs': 'Documentation', components: { label: 'Parts', href: '/library' } }}
      />
    );
    expect(screen.getByRole('link', { name: 'Documentation' }).getAttribute('href')).toBe(
      '/docs'
    );
    expect(screen.getByRole('link', { name: 'Parts' }).getAttribute('href')).toBe('/library');
    expect(
      first.container.querySelector('.fkc-breadcrumb__text[aria-current="page"]')!.textContent
    ).toBe('Extra');
    first.unmount();

    const second = render(
      <Breadcrumb
        pathname="/docs/components"
        routes={(path) => (path === '/docs' ? 'Handbook' : undefined)}
      />
    );
    expect(screen.getByRole('link', { name: 'Handbook' }).getAttribute('href')).toBe('/docs');
    expect(
      second.container.querySelector('.fkc-breadcrumb__text[aria-current="page"]')!.textContent
    ).toBe('Components');
    second.unmount();

    render(
      <Breadcrumb
        pathname="/docs/components/extra"
        routes={(segment) => (segment === 'components' ? 'Parts' : undefined)}
      />
    );
    expect(screen.getByRole('link', { name: 'Parts' }).getAttribute('href')).toBe(
      '/docs/components'
    );
  });

  it('repairs invalid percent-encoding and capitalises outside ASCII', () => {
    const { container, unmount } = render(<Breadcrumb pathname="/bad%zz" />);
    expect(container.querySelector('.fkc-breadcrumb__text[aria-current="page"]')!.textContent).toBe(
      'Bad Zz'
    );
    expect(screen.getByRole('navigation').textContent).not.toContain('%');
    unmount();

    const second = render(<Breadcrumb pathname="/über/straße" />);
    expect(screen.getByRole('link', { name: 'Über' }).getAttribute('href')).toBe('/über');
    expect(
      second.container.querySelector('.fkc-breadcrumb__text[aria-current="page"]')!.textContent
    ).toBe('Straße');
  });

  it('takes homeLabel from the prop and from the text registry by default', () => {
    const first = render(<Breadcrumb pathname="/docs" routes={routes} homeLabel="Start" />);
    expect(screen.getByRole('link', { name: 'Start' }).getAttribute('href')).toBe('/');
    first.unmount();

    render(
      <ForgeKCProvider texts={{ 'breadcrumb.home': 'Início' }}>
        <Breadcrumb pathname="/docs" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('link', { name: 'Início' }).getAttribute('href')).toBe('/');
  });
});

describe('Breadcrumb — review regressions', () => {
  it('does not repeat the first crumb when two items collapse at maxItems 1', () => {
    const { container } = render(<Breadcrumb items={items.slice(0, 2)} maxItems={1} />);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getAllByRole('link', { name: 'Home' })).toHaveLength(1);
    expect(container.querySelector('.fkc-breadcrumb__text[aria-current="page"]')!.textContent).toBe(
      'Products'
    );
  });

  it('resets an expanded trail when the items shrink', () => {
    const { container, rerender } = render(<Breadcrumb items={items} maxItems={1} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show path' }));
    expect(
      container.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-collapsed')
    ).toBe(false);

    rerender(<Breadcrumb items={items.slice(0, 2)} maxItems={1} />);
    expect(
      container.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-collapsed')
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Show path' }).getAttribute('aria-expanded')
    ).toBe('false');
  });

  it('the control name follows the state and separators mirror in RTL', () => {
    render(<Breadcrumb items={items} maxItems={1} />);
    const expand = screen.getByRole('button', { name: 'Show path' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    const separatorSvg = document.querySelector('.fkc-breadcrumb__separator svg')!;
    expect(separatorSvg.getAttribute('class')).toContain('fkc-icon--directional');
    fireEvent.click(expand);
    expect(
      screen.getByRole('button', { name: 'Hide path' }).getAttribute('aria-expanded')
    ).toBe('true');
  });

  it('exposes a truncated crumb label through title and caps it with a token', () => {
    const { container } = render(
      <Breadcrumb items={[{ label: 'A very long crumb', href: '/long' }]} />
    );
    expect(container.querySelector('.fkc-breadcrumb__text')!.getAttribute('title')).toBe(
      'A very long crumb'
    );
    const source = css();
    expect(source).not.toContain('14rem');
    expect(source).toContain('var(--fkc-breadcrumb-link-max, var(--_link-max))');
  });

  it('puts the ellipsis on the label element that actually paints it', () => {
    const source = css();
    const labelStart = source.indexOf('.fkc-breadcrumb__label {');
    expect(labelStart).toBeGreaterThanOrEqual(0);
    const labelRule = source.slice(labelStart, source.indexOf('}', labelStart));
    expect(labelRule).toContain('text-overflow: ellipsis');

    const linkStart = source.indexOf('.fkc-breadcrumb__link {');
    const linkRule = source.slice(linkStart, source.indexOf('}', linkStart));
    expect(linkRule).not.toContain('text-overflow');
  });

  it('uses tokens for the underline offset and keeps focus in forced colors', () => {
    const source = css();
    expect(source).not.toContain('text-underline-offset: 2px');
    expect(source).toContain('text-underline-offset: var(--fkc-stroke-2)');
    expect(source).toContain('@media (forced-colors: active)');
    expect(source).toContain('outline: var(--fkc-stroke-2) solid Highlight');
  });

  it('scrolls the trail horizontally instead of stacking rows', () => {
    const source = css();
    const listStart = source.indexOf('.fkc-breadcrumb__list {');
    const listRule = source.slice(listStart, source.indexOf('}', listStart));
    expect(listRule).toContain('flex-wrap: nowrap');
    expect(listRule).toContain('overflow-x: auto');
  });

  it('fades the expanded trail with tokens and shows only the parent on mobile', () => {
    const source = css();
    expect(source).toContain('fkc-breadcrumb-fade var(--fkc-duration-fast) var(--fkc-ease-out)');
    expect(source).toContain('@media (prefers-reduced-motion: reduce)');
    expect(source).toContain('@container (max-width: 28rem)');
    expect(source).toContain('data-fkc-mobile');
    expect(source).toContain('data-fkc-parent');
  });
});

describe('Breadcrumb — customization contract', () => {
  it('applies maxItems from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Breadcrumb: { maxItems: 0 } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Breadcrumb items={items} />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-breadcrumb__expand')).toBeNull();
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Breadcrumb items={items} maxItems={4} />
      </ForgeKCProvider>
    );
    expect(second.querySelector('.fkc-breadcrumb__expand')).toBeTruthy();
  });

  it('puts classNames.list and styles.list on the ordered list', () => {
    const { container } = render(
      <Breadcrumb
        items={items.slice(0, 2)}
        classNames={{ list: 'list-class' }}
        styles={{ list: { gap: 2 } }}
      />
    );
    const list = container.querySelector('.fkc-breadcrumb__list') as HTMLElement;
    expect(list.className).toBe('fkc-breadcrumb__list list-class');
    expect(list.style.gap).toBe('2px');
  });

  it('unstyled removes the fkc-breadcrumb classes but keeps data attributes and ARIA', () => {
    const { container } = render(
      <Breadcrumb unstyled className="app-trail" items={items} maxItems={0} />
    );
    const nav = container.querySelector('nav') as HTMLElement;
    expect(nav.className).toBe('app-trail');
    expect(nav.getAttribute('aria-label')).toBe('Breadcrumb');
    expect(container.querySelector('.fkc-breadcrumb')).toBeNull();
    expect(container.querySelector('.fkc-breadcrumb__list')).toBeNull();
    expect(container.querySelector('.fkc-breadcrumb__link')).toBeNull();
  });

  it('puts style on the root nav and forwards root HTML attributes', () => {
    const { container } = render(
      <Breadcrumb items={items.slice(0, 2)} style={{ marginTop: 4 }} id="trail" data-testid="trail" />
    );
    const nav = container.querySelector('nav') as HTMLElement;
    expect(nav.style.marginTop).toBe('4px');
    expect(nav.id).toBe('trail');
    expect(nav.getAttribute('data-testid')).toBe('trail');
  });
});

describe('Breadcrumb — responsive layout (RS1)', () => {
  it('a wide container keeps the trail and any maxItems collapse', () => {
    const { container } = render(<Breadcrumb items={items} maxItems={0} />);
    expect(container.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-narrow')).toBe(false);
    expect(screen.getAllByRole('link')).toHaveLength(items.length - 1);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('a narrow container keeps first and last and puts the middle in a menu', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);

    const { container } = render(<Breadcrumb items={items} maxItems={0} />);
    expect(container.querySelector('.fkc-breadcrumb')!.hasAttribute('data-fkc-narrow')).toBe(true);
    expect(screen.getByRole('link', { name: 'Home' })).toBeTruthy();
    expect(container.querySelector('[aria-current="page"]')!.textContent).toBe('Profile');
    expect(screen.queryByRole('link', { name: 'Products' })).toBeNull();

    const expand = screen.getByRole('button', { name: 'More breadcrumb items' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    expect(expand.getAttribute('aria-haspopup')).toBe('menu');
    fireEvent.click(expand);
    expect(expand.getAttribute('aria-expanded')).toBe('true');
    const menu = screen.getByRole('menu', { name: 'More breadcrumb items' });
    expect(menu.querySelectorAll('[role="menuitem"]')).toHaveLength(items.length - 2);
    expect(menu.textContent).toContain('Products');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(expand);
    vi.unstubAllGlobals();
  });

  it('truncated labels keep their full text in a tooltip', () => {
    const { container } = render(<Breadcrumb items={[{ label: 'A very long crumb', href: '/long' }]} />);
    expect(container.querySelector('.fkc-breadcrumb__text')!.getAttribute('title')).toBe(
      'A very long crumb'
    );
    expect(css()).toContain('text-overflow: ellipsis');
  });
});
