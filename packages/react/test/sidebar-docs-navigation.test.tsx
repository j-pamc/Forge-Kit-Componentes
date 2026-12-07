import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Sidebar } from '../src';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

const nestedGroups = [
  {
    id: 'components',
    label: 'Components',
    count: 12,
    items: [
      {
        id: 'buttons',
        label: 'Buttons',
        items: [
          { id: 'button', label: 'Button', href: '/docs/components/button' },
          { id: 'icon-button', label: 'Icon Button', href: '/docs/components/icon-button' }
        ]
      }
    ]
  }
];

describe('Sidebar — nested data', () => {
  it('renders nested items with a chevron, aria-expanded and a group count', () => {
    const { container } = render(<Sidebar groups={nestedGroups} showCount />);

    const groupSummary = screen.getByText('Components').closest('summary')!;
    expect(groupSummary.getAttribute('aria-expanded')).toBe('true');
    expect(groupSummary.querySelector('.fkc-sidebar__chevron')).toBeTruthy();
    expect(container.querySelector('.fkc-sidebar__count')?.textContent).toBe('12');
    expect(screen.getByLabelText('12 items')).toBeTruthy();

    const itemSummary = screen.getByText('Buttons').closest('summary')!;
    expect(itemSummary.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(itemSummary);
    expect(itemSummary.getAttribute('aria-expanded')).toBe('true');
    expect(
      within(container.querySelector('.fkc-sidebar__nav')!).getByRole('link', { name: 'Button' })
    ).toBeTruthy();
  });

  it('renders icons, badges, hrefs, onSelect and disabled items', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Sidebar
        items={[
          { id: 'inbox', label: 'Inbox', icon: <span>I</span>, badge: 7, href: '/inbox' },
          { id: 'gone', label: 'Gone', onSelect, disabled: true }
        ]}
      />
    );

    expect(container.querySelector('.fkc-sidebar__icon')?.textContent).toBe('I');
    expect(container.querySelector('.fkc-sidebar__badge')?.textContent).toBe('7');
    expect(screen.getByRole('link', { name: /Inbox/ }).getAttribute('href')).toBe('/inbox');

    const disabled = screen.getByRole('button', { name: 'Gone' });
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
    expect(disabled.hasAttribute('disabled')).toBe(true);
    fireEvent.click(disabled);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('lets groups collapse without losing their accessible list name', () => {
    render(<Sidebar groups={[{ id: 'g', label: 'Main', items: [{ id: 'h', label: 'Home', href: '/' }] }]} />);
    const summary = screen.getByText('Main').closest('summary')!;
    const nav = screen.getByRole('navigation', { name: 'Sidebar navigation' });
    expect(within(nav).getByRole('list', { name: 'Main' })).toBeTruthy();
    fireEvent.click(summary);
    expect(summary.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(summary);
    expect(summary.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('Sidebar — sections and separators', () => {
  it('renders a section heading and a separator between groups', () => {
    const { container } = render(
      <Sidebar
        groups={[
          { id: 'guides', label: 'Guides', items: [{ id: 'start', label: 'Start', href: '/start' }] },
          { type: 'section', label: 'Reference' },
          { type: 'separator' },
          { id: 'api', label: 'API', items: [{ id: 'button', label: 'Button', href: '/button' }] }
        ]}
      />
    );
    expect(container.querySelector('.fkc-sidebar__section-label')?.textContent).toBe('Reference');
    expect(container.querySelector('hr.fkc-sidebar__separator')).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: 'Sidebar navigation' });
    expect(within(nav).getByRole('link', { name: 'Start' })).toBeTruthy();
    expect(within(nav).getByRole('list', { name: 'API' })).toBeTruthy();
  });
});

describe('Sidebar — filter', () => {
  const groups = [
    {
      id: 'helpers',
      label: 'Helpers',
      items: [
        { id: 'colors', label: 'Colors', href: '/colors' },
        { id: 'icons', label: 'Icons', href: '/icons' }
      ]
    },
    { id: 'reference', label: 'Reference', items: [{ id: 'button', label: 'Button', href: '/button' }] }
  ];

  it('filters items, keeps their groups, highlights matches and reports no results', () => {
    const onFilterChange = vi.fn();
    const { container } = render(<Sidebar groups={groups} filter onFilterChange={onFilterChange} />);
    const nav = screen.getByRole('navigation', { name: 'Sidebar navigation' });
    const search = screen.getByRole('searchbox', { name: 'Filter' });

    fireEvent.change(search, { target: { value: 'but' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('but');
    expect(within(nav).getByRole('link', { name: 'Button' })).toBeTruthy();
    expect(within(nav).queryByRole('link', { name: 'Colors' })).toBeNull();
    expect(within(nav).getByRole('list', { name: 'Reference' })).toBeTruthy();
    expect(container.querySelector('mark')?.textContent).toBe('But');

    fireEvent.change(search, { target: { value: 'nothing' } });
    expect(screen.getByRole('status').textContent).toBe('No results');

    fireEvent.change(search, { target: { value: '' } });
    expect(within(nav).getByRole('link', { name: 'Colors' })).toBeTruthy();
  });

  it('accepts a string seed and clears the filter on Escape', () => {
    render(<Sidebar groups={groups} filter="ico" />);
    const search = screen.getByRole('searchbox', { name: 'Filter' }) as HTMLInputElement;
    expect(search.value).toBe('ico');
    expect(screen.getByRole('link', { name: 'Icons' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Colors' })).toBeNull();
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(search.value).toBe('');
  });
});

describe('Sidebar — active item', () => {
  const groups = [
    {
      id: 'components',
      label: 'Components',
      items: [
        {
          id: 'buttons',
          label: 'Buttons',
          items: [
            { id: 'button', label: 'Button', href: '/button' },
            { id: 'other', label: 'Other', href: '/other' }
          ]
        }
      ]
    }
  ];

  it('marks the active href, expands its branches and reveals it', () => {
    const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    const scrollIntoView = vi.fn();
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView
    });
    try {
      const { rerender } = render(<Sidebar groups={groups} activeHref="/button" />);
      expect(screen.getByRole('link', { name: 'Button' }).getAttribute('aria-current')).toBe('page');
      expect(screen.getByText('Buttons').closest('summary')!.getAttribute('aria-expanded')).toBe('true');
      expect(screen.getByText('Components').closest('summary')!.getAttribute('aria-expanded')).toBe('true');
      expect(scrollIntoView).toHaveBeenCalled();

      scrollIntoView.mockClear();
      rerender(<Sidebar groups={groups} activeHref="/other" />);
      expect(screen.getByRole('link', { name: 'Other' }).getAttribute('aria-current')).toBe('page');
      expect(screen.getByRole('link', { name: 'Button' }).hasAttribute('aria-current')).toBe(false);
      expect(scrollIntoView).toHaveBeenCalled();
    } finally {
      if (descriptor) Object.defineProperty(Element.prototype, 'scrollIntoView', descriptor);
      else Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    }
  });

  it('supports an isActive predicate', () => {
    render(<Sidebar groups={groups} isActive={(item) => item.id === 'button'} />);
    expect(screen.getByRole('link', { name: 'Button' }).getAttribute('aria-current')).toBe('page');
  });
});

describe('Sidebar — sticky, drawer and persistence', () => {
  const groups = [{ id: 'g', label: 'Main', items: [{ id: 'h', label: 'Home', href: '/' }] }];

  it('sticks by default and can opt out', () => {
    const { container, rerender } = render(<Sidebar groups={groups} />);
    const root = container.querySelector('.fkc-sidebar')!;
    expect(root.hasAttribute('data-fkc-sticky')).toBe(true);
    rerender(<Sidebar groups={groups} sticky={false} />);
    expect(root.hasAttribute('data-fkc-sticky')).toBe(false);
  });

  it('becomes a drawer below the drawerBelow breakpoint', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    const media = {
      matches: true,
      media: '(max-width: 900px)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: () => true
    };
    const matchMedia = vi.fn(() => media);
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: matchMedia });
    try {
      const { container } = render(<Sidebar groups={groups} drawerBelow={900} />);
      expect(matchMedia).toHaveBeenCalledWith('(max-width: 900px)');
      expect(container.querySelector('.fkc-sidebar')!.hasAttribute('data-fkc-drawer')).toBe(true);
    } finally {
      if (descriptor) Object.defineProperty(window, 'matchMedia', descriptor);
      else Reflect.deleteProperty(window, 'matchMedia');
    }
  });

  it('remembers open groups separately from the collapsed rail', () => {
    const first = render(<Sidebar groups={groups} persist="docs" />);
    const summary = screen.getByText('Main').closest('summary')!;
    fireEvent.click(summary);
    expect(summary.getAttribute('aria-expanded')).toBe('false');
    expect(JSON.parse(window.localStorage.getItem('fkc-sidebar:docs:open')!)['g:g']).toBe(false);
    first.unmount();

    render(<Sidebar groups={groups} persist="docs" />);
    expect(screen.getByText('Main').closest('summary')!.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Sidebar — keyboard navigation', () => {
  it('moves between items with arrows, Home and End, and supports type-ahead', () => {
    render(
      <Sidebar
        groups={[
          {
            id: 'main',
            label: 'Main',
            items: [
              { id: 'alpha', label: 'Alpha', href: '/alpha' },
              { id: 'projects', label: 'Projects', href: '/projects' },
              { id: 'settings', label: 'Settings', href: '/settings' }
            ]
          }
        ]}
      />
    );
    const alpha = screen.getByRole('link', { name: 'Alpha' });
    alpha.focus();
    fireEvent.keyDown(alpha, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Projects' }));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Settings' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(document.activeElement).toBe(alpha);
    fireEvent.keyDown(alpha, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Settings' }));
    fireEvent.keyDown(document.activeElement!, { key: 'p' });
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Projects' }));
  });

  it('collapses and expands groups with Left/Right and focuses the parent group', () => {
    render(<Sidebar groups={nestedGroups} />);
    const group = screen.getByText('Components').closest('summary')!;
    group.focus();
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    expect(group.getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(group, { key: 'ArrowRight' });
    expect(group.getAttribute('aria-expanded')).toBe('true');

    const item = screen.getByText('Buttons').closest('summary')!;
    const link = screen.getByRole('link', { name: 'Button' });
    link.focus();
    fireEvent.keyDown(link, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(item);
  });
});

describe('Sidebar — composition API', () => {
  it('renders Sidebar.Group, Sidebar.Item, Sidebar.Section and Sidebar.Separator alongside data', () => {
    const { container } = render(
      <Sidebar
        items={[{ id: 'home', label: 'Home', href: '/' }]}
        activeHref="/colors"
        filter
        showCount
      >
        <Sidebar.Section label="Helpers">
          <Sidebar.Group id="helpers" label="Helpers">
            <Sidebar.Item id="colors" label="Colors" href="/colors" />
            <Sidebar.Item id="icons" label="Icons" href="/icons" />
          </Sidebar.Group>
        </Sidebar.Section>
        <Sidebar.Separator />
        <Sidebar.Group id="reference" label="Reference">
          <Sidebar.Item id="button" label="Button" href="/button" />
        </Sidebar.Group>
      </Sidebar>
    );

    expect(container.querySelector('.fkc-sidebar__section-label')?.textContent).toBe('Helpers');
    expect(container.querySelector('hr.fkc-sidebar__separator')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Home' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Button' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Colors' }).getAttribute('aria-current')).toBe('page');
    expect(container.querySelectorAll('.fkc-sidebar__count')).toHaveLength(2);
    expect(screen.getByRole('searchbox', { name: 'Filter' })).toBeTruthy();
  });
});

describe('Sidebar — docs navigation CSS', () => {
  const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'sidebar.css'), 'utf8');

  it('a long label never widens the column into a sideways scroll', () => {
    expect(css).toMatch(/\.fkc-sidebar__list \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(css).toMatch(/\.fkc-sidebar\[data-fkc-sticky\] \{[^}]*overflow-x: hidden;/);
  });

  it('only the tree scrolls in the sticky sidebar, so the filter never covers a link', () => {
    expect(css).toMatch(/\.fkc-sidebar\[data-fkc-sticky\] \{[^}]*overflow-y: hidden;/);
    expect(css).toMatch(/\.fkc-sidebar\[data-fkc-sticky\] > \.fkc-sidebar__nav \{[^}]*overflow-y: auto;/);
    expect(css).not.toMatch(/\.fkc-sidebar__filter-wrap \{[^}]*position: sticky;/);
  });
});
