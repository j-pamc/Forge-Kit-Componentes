import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { Sidebar } from '../src';

const groups = [
  {
    id: 'start',
    label: 'Start',
    items: [
      { id: 'home', label: 'Home', href: '/' },
      { id: 'intro', label: 'Intro', href: '/intro' }
    ]
  },
  {
    id: 'docs',
    label: 'Docs',
    items: [
      { id: 'button', label: 'Button', href: '/docs/button' },
      { id: 'card', label: 'Card', href: '/docs/card' }
    ]
  }
];

const scrollable = (node: HTMLElement) => node as HTMLElement & { _top?: number };

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTop', {
    configurable: true,
    get() {
      return scrollable(this)._top ?? 0;
    },
    set(value: number) {
      scrollable(this)._top = value;
    }
  });
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

const sidebarRoot = () => document.querySelector<HTMLElement>('.fkc-sidebar')!;
/** The scrolling part of a sticky sidebar: the tree, under the filter. */
const sidebarScroller = () => document.querySelector<HTMLElement>('.fkc-sidebar > .fkc-sidebar__nav')!;
const groupSummary = (index: number): HTMLElement => {
  const summary = document.querySelectorAll<HTMLElement>('summary.fkc-sidebar__group-summary')[index];
  if (!summary) throw new Error(`No group summary at index ${index}`);
  return summary;
};

describe('Sidebar state across navigations', () => {
  it('keeps the same node, open groups and scroll position when the active item changes', () => {
    const { rerender } = render(<Sidebar groups={groups} activeHref="/" defaultGroupOpen={false} />);
    const before = sidebarRoot();
    fireEvent.click(groupSummary(1));
    sidebarScroller().scrollTop = 120;
    fireEvent.scroll(sidebarScroller());

    rerender(<Sidebar groups={groups} activeHref="/docs/card" defaultGroupOpen={false} />);

    expect(sidebarRoot()).toBe(before);
    expect(sidebarScroller().scrollTop).toBe(120);
    expect(groupSummary(1).getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('[aria-current="page"]')?.textContent).toContain('Card');
  });

  it('restores open groups and scroll position after a remount under the same persist key', () => {
    const first = render(<Sidebar groups={groups} persist="nav-test" defaultGroupOpen={false} />);
    fireEvent.click(groupSummary(1));
    sidebarScroller().scrollTop = 64;
    fireEvent.scroll(sidebarScroller());
    first.unmount();

    render(<Sidebar groups={groups} persist="nav-test" defaultGroupOpen={false} />);

    expect(groupSummary(1).getAttribute('aria-expanded')).toBe('true');
    expect(sidebarScroller().scrollTop).toBe(64);
  });

  it('does not pull the tree back to the active item when the reader moved it', () => {
    const reveal = vi.fn();
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: reveal });
    try {
      // Scrolled in the server HTML, before React hydrates it.
      const view = <Sidebar groups={groups} activeHref="/" defaultGroupOpen={false} />;
      const container = document.createElement('div');
      document.body.append(container);
      container.innerHTML = renderToString(view);
      sidebarScroller().scrollTop = 300;
      const hydrated = render(view, { container, hydrate: true });
      expect(reveal).not.toHaveBeenCalled();
      hydrated.unmount();
      container.remove();

      // Opening another group after the active item was shown.
      render(view);
      expect(reveal).toHaveBeenCalled();
      reveal.mockClear();
      fireEvent.click(groupSummary(1));
      expect(reveal).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    }
  });
});
