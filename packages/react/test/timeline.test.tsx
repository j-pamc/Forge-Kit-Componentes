/**
 * Spec tests — Timeline (spec/components/Timeline.md; contract: src/Timeline/component.json)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Timeline, type TimelineItem } from '../src';

afterEach(cleanup);

const items: TimelineItem[] = [
  { id: 'a', title: 'Order placed', time: '2026-11-10', description: 'Payment confirmed.' },
  { id: 'b', title: 'Packed', time: '2026-11-11' },
  { id: 'c', title: 'Shipped', time: '2026-11-12', tone: 'success' }
];

describe('Timeline — ordered list and event content', () => {
  it('renders an ol with the accessible name and one li per event', () => {
    render(<Timeline label="Order history" items={items} />);
    const list = screen.getByRole('list', { name: 'Order history' });
    expect(list.tagName).toBe('OL');
    expect(list.className).toContain('fkc-timeline');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByRole('listitem')[0]!.className).toContain('fkc-timeline__item');
  });

  it('each event has the title, the description and a time with datetime when it parses', () => {
    render(<Timeline label="Order history" items={items} />);
    const time = screen.getByText('2026-11-10');
    expect(time.tagName).toBe('TIME');
    expect(time.getAttribute('datetime')).toBe('2026-11-10');
    expect(screen.getByText('Order placed').className).toContain('fkc-timeline__title');
    expect(screen.getByText('Payment confirmed.').className).toContain('fkc-timeline__description');
  });

  it('a time that does not parse as a date has no datetime attribute', () => {
    render(<Timeline label="Log" items={[{ id: 'a', title: 'Boot', time: '10:30' }]} />);
    expect(screen.getByText('10:30').getAttribute('datetime')).toBeNull();
  });

  it('keeps the default accessible name in the registry and lets the provider override it', () => {
    const { unmount } = render(<Timeline items={items} />);
    expect(screen.getByRole('list').getAttribute('aria-label')).toBe('Timeline');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'timeline.label': 'Timeline of events' }}>
        <Timeline items={items} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('list', { name: 'Timeline of events' })).toBeTruthy();
  });
});

describe('Timeline — audit BG4', () => {
  it('accepts texts for the accessible name', () => {
    render(<Timeline texts={{ label: 'Activity' }} items={items} />);
    expect(screen.getByRole('list', { name: 'Activity' })).toBeTruthy();
  });

  it('accepts an icon name string for the marker', () => {
    const { container } = render(
      <Timeline label="Log" items={[{ id: 'a', title: 'Boot', icon: 'check-circle' }]} />
    );
    expect(container.querySelector('.fkc-timeline__marker .fkc-icon')).toBeTruthy();
  });
});

describe('Timeline — tone and marker', () => {
  it('sets data-fkc-tone and renders a decorative, text-free marker', () => {
    render(<Timeline label="Order history" items={items} />);
    const rows = screen.getAllByRole('listitem');
    expect(rows[0]!.getAttribute('data-fkc-tone')).toBe('neutral');
    expect(rows[2]!.getAttribute('data-fkc-tone')).toBe('success');

    const marker = rows[2]!.querySelector('.fkc-timeline__marker')!;
    expect(marker.getAttribute('aria-hidden')).toBe('true');
    expect(marker.textContent).toBe('');
  });

  it('renders the optional icon inside the decorative marker and keeps the title authoritative', () => {
    render(
      <Timeline
        label="Order history"
        items={[{ id: 'a', title: 'Delivered', tone: 'success', icon: '✓' }]}
      />
    );
    const marker = document.querySelector('.fkc-timeline__marker')!;
    expect(marker.getAttribute('aria-hidden')).toBe('true');
    expect(marker.textContent).toBe('✓');
    expect(screen.getByText('Delivered')).toBeTruthy();
  });
});

describe('Timeline — align, reverse and connector', () => {
  it('exposes align on the root and defaults to start', () => {
    const { rerender } = render(<Timeline label="Order history" items={items} />);
    expect(screen.getByRole('list').getAttribute('data-fkc-align')).toBe('start');
    rerender(<Timeline label="Order history" items={items} align="alternate" />);
    expect(screen.getByRole('list').getAttribute('data-fkc-align')).toBe('alternate');
  });

  it('reverse renders the events in reverse order without changing their data', () => {
    const copy = items.map((item) => ({ ...item }));
    render(<Timeline label="Order history" items={items} reverse />);
    const rows = screen.getAllByRole('listitem');
    expect(rows.map((row) => row.querySelector('.fkc-timeline__title')!.textContent)).toEqual([
      'Shipped',
      'Packed',
      'Order placed'
    ]);
    expect(rows.map((row) => row.getAttribute('data-fkc-tone'))).toEqual([
      'success',
      'neutral',
      'neutral'
    ]);
    expect(items).toEqual(copy);
  });

  it('renders one decorative connector between consecutive markers', () => {
    render(<Timeline label="Order history" items={items} />);
    const connectors = document.querySelectorAll('.fkc-timeline__connector');
    expect(connectors).toHaveLength(2);
    for (const connector of connectors) expect(connector.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Timeline — audit fixes', () => {
  it('a caller aria-label names the list in place of the default', () => {
    render(<Timeline items={[{ id: 'a', title: 'Created' }]} aria-label="Order history" />);
    expect(screen.getByRole('list', { name: 'Order history' })).toBeTruthy();
  });
});

describe('Timeline — customization contract', () => {
  it('fills align from components.defaults.Timeline', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { Timeline: { align: 'alternate' } } } }}>
        <Timeline items={items} label="History" />
      </ForgeKCProvider>
    );
    expect((container.querySelector('.fkc-timeline') as HTMLElement).getAttribute('data-fkc-align')).toBe('alternate');
  });

  it('puts classNames.title on the event title', () => {
    render(<Timeline items={items} label="History" classNames={{ title: 'app-title' }} />);
    expect((document.querySelector('.fkc-timeline__title') as HTMLElement).className).toBe('fkc-timeline__title app-title');
  });

  it('unstyled removes the fkc-timeline classes but keeps data-* and ARIA', () => {
    const { container } = render(
      <Timeline items={items} label="History" unstyled className="app-timeline" />
    );
    const root = container.querySelector('[data-fkc-align]') as HTMLElement;
    expect(root.className).toBe('app-timeline');
    expect(root.getAttribute('aria-label')).toBe('History');
    expect(container.querySelector('.fkc-timeline__item')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(<Timeline items={items} label="History" style={{ marginTop: 4 }} />);
    expect((container.querySelector('.fkc-timeline') as HTMLElement).style.marginTop).toBe('4px');
  });

  it('feeds color into the component token', () => {
    const { container } = render(<Timeline items={items} label="History" color="#654321" />);
    expect((container.querySelector('.fkc-timeline') as HTMLElement).style.getPropertyValue('--fkc-timeline-fg')).toBe('#654321');
  });
});
