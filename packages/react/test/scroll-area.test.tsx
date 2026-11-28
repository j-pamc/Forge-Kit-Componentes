/**
 * Spec tests — ScrollArea (spec/components/ScrollArea.md; contract: src/ScrollArea/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { ForgeKCProvider, ScrollArea } from '../src';

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'scroll-area.css'),
  'utf8'
);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Metrics = {
  scrollTop?: number;
  scrollHeight?: number;
  clientHeight?: number;
  scrollLeft?: number;
  scrollWidth?: number;
  clientWidth?: number;
};

function setMetrics(element: HTMLElement, metrics: Metrics) {
  for (const [key, value] of Object.entries(metrics)) {
    Object.defineProperty(element, key, { configurable: true, writable: true, value });
  }
}

class ResizeObserverMock {
  static current: ResizeObserverMock | undefined;
  callback: () => void;

  constructor(callback: () => void) {
    this.callback = callback;
    ResizeObserverMock.current = this;
  }

  observe() {}

  disconnect() {}

  trigger() {
    this.callback();
  }
}

const root = () => document.querySelector('.fkc-scroll-area') as HTMLElement;

describe('ScrollArea — focusable region (behaviour 1)', () => {
  it('renders a focusable div with role=region and the label as accessible name', () => {
    render(<ScrollArea label="Release notes">Long content goes here.</ScrollArea>);
    const region = screen.getByRole('region', { name: 'Release notes' });
    expect(region.tagName).toBe('DIV');
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(region.className).toContain('fkc-scroll-area');
  });

  it('without a label there is no role but the box is still focusable', () => {
    render(<ScrollArea>Long content goes here.</ScrollArea>);
    const element = root();
    expect(element.hasAttribute('role')).toBe(false);
    expect(element.getAttribute('tabindex')).toBe('0');
  });

  it('orientation defaults to vertical and reflects in data-fkc-orientation', () => {
    const { rerender } = render(<ScrollArea>Content</ScrollArea>);
    expect(root().getAttribute('data-fkc-orientation')).toBe('vertical');

    rerender(<ScrollArea orientation="horizontal">Content</ScrollArea>);
    expect(root().getAttribute('data-fkc-orientation')).toBe('horizontal');

    rerender(<ScrollArea orientation="both">Content</ScrollArea>);
    expect(root().getAttribute('data-fkc-orientation')).toBe('both');
  });

  it('overflow follows each orientation in the CSS', () => {
    expect(css).toContain('[data-fkc-orientation="vertical"]');
    expect(css).toContain('overflow-block: auto');
    expect(css).toContain('overflow-inline: hidden');
    expect(css).toContain('[data-fkc-orientation="horizontal"]');
    expect(css).toContain('overflow-block: hidden');
    expect(css).toContain('overflow-inline: auto');
    expect(css).toContain('[data-fkc-orientation="both"]');
  });

  it('applies maxHeight and maxWidth while keeping caller styles', () => {
    render(
      <ScrollArea maxHeight="10rem" maxWidth="20rem" style={{ padding: 4 }}>
        Content
      </ScrollArea>
    );
    const element = root();
    expect(element.style.maxHeight).toBe('10rem');
    expect(element.style.maxWidth).toBe('20rem');
    expect(element.style.padding).toBe('4px');
  });

  it('maxHeight and maxWidth props win over the caller style', () => {
    render(
      <ScrollArea
        maxHeight="10rem"
        maxWidth="20rem"
        style={{ maxHeight: '90rem', maxWidth: '90rem' }}
      >
        Content
      </ScrollArea>
    );
    const element = root();
    expect(element.style.maxHeight).toBe('10rem');
    expect(element.style.maxWidth).toBe('20rem');
  });

  it('keeps a caller style maxHeight and maxWidth when the props are absent', () => {
    render(
      <ScrollArea style={{ maxHeight: '5rem', maxWidth: '8rem' }}>Content</ScrollArea>
    );
    const element = root();
    expect(element.style.maxHeight).toBe('5rem');
    expect(element.style.maxWidth).toBe('8rem');
  });
});

describe('ScrollArea — native scrollbars (behaviour 2)', () => {
  it('styles scrollbar-width and scrollbar-color from the tokens', () => {
    expect(css).toContain('@layer fkc.components');
    expect(css).toContain('scrollbar-width: thin');
    expect(css).toContain(
      'scrollbar-color: var(--fkc-scroll-area-thumb, var(--_thumb)) var(--fkc-scroll-area-track, var(--_track))'
    );
    expect(css).toContain('--_thumb: var(--fkc-color-border-strong)');
    expect(css).toContain('--_track: var(--fkc-color-surface-sunken)');
  });
});

describe('ScrollArea — edge indicators (behaviour 3)', () => {
  it('updates data-fkc-more-* on mount, on resize and on scroll', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    render(
      <ScrollArea shadows maxHeight="10rem">
        Long content
      </ScrollArea>
    );
    const element = root();

    setMetrics(element, { scrollTop: 0, scrollHeight: 200, clientHeight: 80 });
    act(() => ResizeObserverMock.current!.trigger());
    expect(element.hasAttribute('data-fkc-more-start')).toBe(false);
    expect(element.hasAttribute('data-fkc-more-end')).toBe(true);

    setMetrics(element, { scrollTop: 120 });
    fireEvent.scroll(element);
    expect(element.hasAttribute('data-fkc-more-start')).toBe(true);
    expect(element.hasAttribute('data-fkc-more-end')).toBe(false);

    setMetrics(element, { scrollTop: 0 });
    fireEvent.scroll(element);
    expect(element.hasAttribute('data-fkc-more-start')).toBe(false);
    expect(element.hasAttribute('data-fkc-more-end')).toBe(true);
  });

  it('tracks horizontal scroll position in the same attributes', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    render(
      <ScrollArea orientation="horizontal" shadows>
        Wide content
      </ScrollArea>
    );
    const element = root();

    setMetrics(element, { scrollLeft: 0, scrollWidth: 300, clientWidth: 100 });
    act(() => ResizeObserverMock.current!.trigger());
    expect(element.hasAttribute('data-fkc-more-start')).toBe(false);
    expect(element.hasAttribute('data-fkc-more-end')).toBe(true);

    setMetrics(element, { scrollLeft: 200 });
    fireEvent.scroll(element);
    expect(element.hasAttribute('data-fkc-more-start')).toBe(true);
    expect(element.hasAttribute('data-fkc-more-end')).toBe(false);
  });

  it('without shadows the indicators are never set', () => {
    render(<ScrollArea maxHeight="10rem">Long content</ScrollArea>);
    const element = root();
    setMetrics(element, { scrollTop: 50, scrollHeight: 200, clientHeight: 80 });
    fireEvent.scroll(element);
    expect(element.hasAttribute('data-fkc-more-start')).toBe(false);
    expect(element.hasAttribute('data-fkc-more-end')).toBe(false);
  });

  it('paints a gradient for each edge with more content', () => {
    expect(css).toContain('[data-fkc-more-start]');
    expect(css).toContain('[data-fkc-more-end]');
    expect(css).toContain('linear-gradient');
    expect(css).toContain('--_shadow: var(--fkc-color-border-strong)');
    expect(css).toContain('var(--fkc-scroll-area-shadow, var(--_shadow))');
  });
});

describe('ScrollArea — containment (behaviour 4)', () => {
  it('never forces the page to scroll sideways', () => {
    expect(css).toContain('min-inline-size: 0');
    expect(css).toContain('max-inline-size: 100%');
  });
});

describe('ScrollArea — pass-through props', () => {
  it('keeps the caller onScroll, className and id', () => {
    const onScroll = vi.fn();
    render(
      <ScrollArea id="notes" className="extra" onScroll={onScroll}>
        Content
      </ScrollArea>
    );
    const element = root();
    expect(element.id).toBe('notes');
    expect(element.className).toContain('fkc-scroll-area');
    expect(element.className).toContain('extra');
    fireEvent.scroll(element);
    expect(onScroll).toHaveBeenCalledTimes(1);
  });
});

describe('ScrollArea — audit fixes', () => {
  it('a caller tabIndex wins over the default tab stop', () => {
    const { container } = render(<ScrollArea tabIndex={-1}><p>x</p></ScrollArea>);
    expect(container.firstElementChild!.getAttribute('tabindex')).toBe('-1');
  });
});

describe('ScrollArea — customization contract', () => {
  it('fills orientation from components.defaults.ScrollArea', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { ScrollArea: { orientation: 'both' } } } }}>
        <ScrollArea><p>x</p></ScrollArea>
      </ForgeKCProvider>
    );
    expect((container.firstElementChild as HTMLElement).getAttribute('data-fkc-orientation')).toBe('both');
  });

  it('puts classNames.root on the root', () => {
    const { container } = render(<ScrollArea classNames={{ root: 'app-scroll' }}><p>x</p></ScrollArea>);
    expect((container.firstElementChild as HTMLElement).className).toBe('fkc-scroll-area app-scroll');
  });

  it('unstyled removes the base class but keeps data-* and the tab stop', () => {
    const { container } = render(<ScrollArea unstyled className="app-scroll"><p>x</p></ScrollArea>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('app-scroll');
    expect(root.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(root.getAttribute('tabindex')).toBe('0');
  });

  it('puts style on the root', () => {
    const { container } = render(<ScrollArea style={{ marginTop: 4 }}><p>x</p></ScrollArea>);
    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe('4px');
  });
});
