/**
 * Spec tests — Scrollspy (spec/components/Scrollspy.md; contract: src/Scrollspy/component.json)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { ForgeKCProvider, Scrollspy } from '../src';

const items = [
  { id: 'intro', label: 'Introduction' },
  { id: 'usage', label: 'Usage' },
  { id: 'api', label: 'API', level: 2 as const }
];

const rectangle = (top: number) =>
  ({
    top,
    bottom: top + 100,
    left: 0,
    right: 0,
    width: 0,
    height: 100,
    x: 0,
    y: top,
    toJSON: () => ({})
  }) as DOMRect;

const addSections = (tops: Record<string, number>) => {
  for (const [id, top] of Object.entries(tops)) {
    const section = document.createElement('section');
    section.id = id;
    section.getBoundingClientRect = () => rectangle(top);
    document.body.appendChild(section);
  }
};

let ioInstances: MockIntersectionObserver[] = [];

class MockIntersectionObserver {
  callback: IntersectionObserverCallback;
  options?: IntersectionObserverInit;
  observed: Element[] = [];
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    ioInstances.push(this);
  }
  observe = (element: Element) => {
    this.observed.push(element);
  };
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = () => [] as IntersectionObserverEntry[];
}

const entry = (id: string, top: number): IntersectionObserverEntry =>
  ({
    target: document.getElementById(id)!,
    isIntersecting: true,
    boundingClientRect: rectangle(top)
  }) as unknown as IntersectionObserverEntry;

const originalIO = (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
const originalMatchMedia = (window as { matchMedia?: unknown }).matchMedia;

beforeEach(() => {
  ioInstances = [];
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  if (originalIO === undefined) delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
  else (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = originalIO;
  if (originalMatchMedia === undefined) delete (window as { matchMedia?: unknown }).matchMedia;
  else (window as { matchMedia?: unknown }).matchMedia = originalMatchMedia;
});

describe('Scrollspy — navigation structure (behaviour 1)', () => {
  it('renders a named nav with an ordered list of links and no active link on mount', () => {
    render(<Scrollspy items={items} />);

    const nav = screen.getByRole('navigation', { name: 'On this page' });
    expect(nav.className).toContain('fkc-scrollspy');

    const list = screen.getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(list.className).toContain('fkc-scrollspy__list');

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#intro', '#usage', '#api']);
    expect(nav.querySelector('[aria-current]')).toBeNull();
    expect(nav.querySelector('[data-fkc-active]')).toBeNull();
  });

  it('uses the label prop and the provider text for the accessible name', () => {
    const { unmount } = render(<Scrollspy items={items} label="Contents" />);
    expect(screen.getByRole('navigation', { name: 'Contents' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'scrollspy.label': 'Nesta página' }}>
        <Scrollspy items={items} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('navigation', { name: 'Nesta página' })).toBeTruthy();
  });

  it('marks exactly the active link with aria-current location and data-fkc-active', () => {
    delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    addSections({ intro: -200, usage: 40, api: 600 });
    render(<Scrollspy items={items} offset={80} />);

    fireEvent.scroll(window);

    const active = screen.getByRole('link', { name: 'Usage' });
    expect(active.getAttribute('aria-current')).toBe('location');
    expect(active.hasAttribute('data-fkc-active')).toBe(true);
    expect(screen.getByRole('link', { name: 'Introduction' }).hasAttribute('aria-current')).toBe(
      false
    );
    expect(screen.getByRole('link', { name: 'API' }).hasAttribute('aria-current')).toBe(false);
  });
});

describe('Scrollspy — active section detection (behaviour 2)', () => {
  it('server rendering has no active link and the first render matches the client', () => {
    const html = renderToString(<Scrollspy items={items} />);
    expect(html).toContain('aria-label="On this page"');
    expect(html).not.toContain('aria-current');
    expect(html).not.toContain('data-fkc-active');
  });

  it('IntersectionObserver uses rootMargin from offset and activates the topmost visible section', () => {
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver =
      MockIntersectionObserver;
    addSections({ intro: 10, usage: 300, api: 600 });
    const onActiveChange = vi.fn();

    render(<Scrollspy items={items} offset={80} onActiveChange={onActiveChange} />);

    const observer = ioInstances[0]!;
    expect(observer.options?.rootMargin).toContain('-80px');
    expect(observer.observed).toHaveLength(3);
    expect(onActiveChange).not.toHaveBeenCalled();

    act(() => {
      observer.callback(
        [entry('usage', 300), entry('intro', 10)],
        observer as unknown as IntersectionObserver
      );
    });

    const active = screen.getByRole('link', { name: 'Introduction' });
    expect(active.getAttribute('aria-current')).toBe('location');
    expect(onActiveChange).toHaveBeenCalledWith('intro');
  });

  it('keeps the topmost visible section active when a later section scrolls into view', () => {
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver =
      MockIntersectionObserver;
    addSections({ intro: 10, usage: 300, api: 600 });
    render(<Scrollspy items={items} offset={80} />);
    const observer = ioInstances[0]!;

    act(() => {
      observer.callback([entry('intro', 10), entry('usage', 300)], observer as unknown as IntersectionObserver);
    });
    // Only `api` changed (it entered); `usage` is still visible and comes first, so it stays active.
    act(() => {
      observer.callback(
        [{ ...entry('intro', -200), isIntersecting: false }, entry('api', 500)] as IntersectionObserverEntry[],
        observer as unknown as IntersectionObserver
      );
    });

    expect(screen.getByRole('link', { name: 'Usage' }).getAttribute('aria-current')).toBe('location');
  });

  it('falls back to a scroll handler when IntersectionObserver is unavailable', () => {
    delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    addSections({ intro: -200, usage: 40, api: 600 });
    const onActiveChange = vi.fn();

    render(<Scrollspy items={items} offset={80} onActiveChange={onActiveChange} />);
    expect(onActiveChange).not.toHaveBeenCalled();

    fireEvent.scroll(window);

    expect(screen.getByRole('link', { name: 'Usage' }).getAttribute('aria-current')).toBe(
      'location'
    );
    expect(onActiveChange).toHaveBeenCalledWith('usage');
  });

  it('listens on the container selector instead of the window when provided', () => {
    delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    const panel = document.createElement('div');
    panel.className = 'scroll-panel';
    panel.getBoundingClientRect = () => rectangle(100);
    document.body.appendChild(panel);
    addSections({ intro: 40, usage: 140, api: 900 });

    render(<Scrollspy items={items} offset={80} container=".scroll-panel" />);
    fireEvent.scroll(panel);

    expect(screen.getByRole('link', { name: 'Usage' }).getAttribute('aria-current')).toBe(
      'location'
    );
  });
});

describe('Scrollspy — link activation (behaviour 3)', () => {
  it('click activates immediately, scrolls smoothly and focuses the section', () => {
    delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    addSections({ intro: 0, usage: 300, api: 600 });
    const onActiveChange = vi.fn();
    const target = document.getElementById('usage')!;
    const scrollIntoView = vi.fn();
    target.scrollIntoView = scrollIntoView;
    const matchMedia = vi.fn().mockReturnValue({ matches: false });
    (window as { matchMedia?: unknown }).matchMedia = matchMedia;

    render(<Scrollspy items={items} onActiveChange={onActiveChange} />);
    fireEvent.click(screen.getByRole('link', { name: 'Usage' }));

    expect(screen.getByRole('link', { name: 'Usage' }).getAttribute('aria-current')).toBe(
      'location'
    );
    expect(onActiveChange).toHaveBeenCalledWith('usage');
    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(target.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(target);
    expect(window.location.hash).toBe('#usage');
  });

  it('ignores an invalid container selector instead of crashing', () => {
    addSections({ intro: 0, usage: 300, api: 600 });
    expect(() => render(<Scrollspy items={items} container="[invalid" />)).not.toThrow();
  });

  it('uses instant scrolling when prefers-reduced-motion is set', () => {
    delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    addSections({ intro: 0, usage: 300, api: 600 });
    const target = document.getElementById('usage')!;
    const scrollIntoView = vi.fn();
    target.scrollIntoView = scrollIntoView;
    (window as { matchMedia?: unknown }).matchMedia = vi
      .fn()
      .mockReturnValue({ matches: true });

    render(<Scrollspy items={items} />);
    fireEvent.click(screen.getByRole('link', { name: 'Usage' }));

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    expect(document.activeElement).toBe(target);
  });
});

describe('Scrollspy — nested levels (behaviour 4)', () => {
  it('level 2 items carry data-fkc-level and are indented with a logical property', () => {
    render(<Scrollspy items={items} />);
    const api = screen.getByRole('link', { name: 'API' }).closest('.fkc-scrollspy__item')!;
    const intro = screen.getByRole('link', { name: 'Introduction' }).closest('.fkc-scrollspy__item')!;
    expect(api.getAttribute('data-fkc-level')).toBe('2');
    expect(intro.getAttribute('data-fkc-level')).toBe('1');

    const stylesheet = readFileSync(
      path.resolve(process.cwd(), '../styles/src/components/scrollspy.css'),
      'utf8'
    );
    expect(stylesheet).toContain('.fkc-scrollspy__item[data-fkc-level="2"]');
    expect(stylesheet).toContain('padding-inline-start');
    expect(stylesheet).not.toContain('padding-left');
  });
});

describe('Scrollspy — audit fixes', () => {
  it('css: a long list scrolls inside its slot', () => {
    const source = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'scrollspy.css'), 'utf8');
    expect(source).toMatch(/\.fkc-scrollspy \{[^}]*overflow-y: auto/);
  });
});

describe('Scrollspy — title, sticky and collapsible (catalog index)', () => {
  it('shows the title from the messages registry and accepts an override', () => {
    const { unmount } = render(<Scrollspy items={items} />);
    expect(document.querySelector('.fkc-scrollspy__title')?.textContent).toBe('On this page');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'scrollspy.title': 'Nesta página' }}>
        <Scrollspy items={items} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-scrollspy__title')?.textContent).toBe('Nesta página');
    cleanup();

    render(<Scrollspy items={items} title="Contents" />);
    expect(document.querySelector('.fkc-scrollspy__title')?.textContent).toBe('Contents');
    cleanup();

    render(<Scrollspy items={items} title="" />);
    expect(document.querySelector('.fkc-scrollspy__title')).toBeNull();
  });

  it('marks a sticky index with the position attribute', () => {
    render(<Scrollspy items={items} sticky />);
    expect(screen.getByRole('navigation').hasAttribute('data-fkc-sticky')).toBe(true);
  });

  it('toggles the narrow-container disclosure with aria-expanded', () => {
    render(<Scrollspy items={items} collapsible />);

    const nav = screen.getByRole('navigation');
    const toggle = screen.getByRole('button', { name: /On this page/ });
    const list = screen.getByRole('list');

    // Starts closed: on a narrow container only the "On this page" toggle shows.
    expect(nav.hasAttribute('data-fkc-collapsible')).toBe(true);
    expect(nav.hasAttribute('data-fkc-expanded')).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(list.id);

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(nav.hasAttribute('data-fkc-expanded')).toBe(true);

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(nav.hasAttribute('data-fkc-expanded')).toBe(false);
  });

  it('defaultExpanded starts the narrow disclosure open', () => {
    render(<Scrollspy items={items} collapsible defaultExpanded />);
    expect(screen.getByRole('button', { name: /On this page/ }).getAttribute('aria-expanded')).toBe('true');
  });

  it('css: level 3 is indented twice and the sticky token is exposed', () => {
    const source = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'scrollspy.css'),
      'utf8'
    );
    expect(source).toContain('.fkc-scrollspy__item[data-fkc-level="3"]');
    expect(source).toContain('--fkc-scrollspy-sticky-top:');
    expect(source).toContain('@container fkc-scrollspy');
    expect(source).not.toContain('padding-left');
  });
});

describe('Scrollspy — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Scrollspy: { label: 'From config' } } } }}>
        <Scrollspy items={items} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('navigation', { name: 'From config' })).toBeTruthy();
  });

  it('classNames.link lands on the links and style lands on the root', () => {
    render(<Scrollspy items={items} classNames={{ link: 'my-link' }} style={{ marginTop: 4 }} />);
    const nav = screen.getByRole('navigation') as HTMLElement;
    expect(nav.style.marginTop).toBe('4px');
    expect(screen.getAllByRole('link')[0]!.className).toContain('my-link');
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    render(<Scrollspy items={items} unstyled className="app-scrollspy" />);
    const nav = screen.getByRole('navigation');
    expect(nav.className).toBe('app-scrollspy');
    expect(nav.getAttribute('aria-label')).toBeTruthy();
    expect(nav.querySelector('.fkc-scrollspy__list')).toBeNull();
  });
});
