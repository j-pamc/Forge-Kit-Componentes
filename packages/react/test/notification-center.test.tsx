/**
 * Spec tests — NotificationCenter (spec/components/NotificationCenter.md; contract: src/NotificationCenter/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, NotificationCenter } from '../src';

afterEach(cleanup);

const items = [
  { id: '1', title: 'Build finished', time: 'Just now' },
  { id: '2', title: 'New comment', description: 'Ada replied on T-101', read: true }
];

describe('NotificationCenter — region, header and list', () => {
  it('renders a named region with the unread count, mark-all button and a list', () => {
    render(<NotificationCenter label="Inbox" items={items} />);
    const region = screen.getByRole('region', { name: 'Inbox' });
    expect(region.className).toContain('fkc-notification-center');
    expect(screen.getByText('1 unread')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeTruthy();
    expect(screen.getByRole('list')).toBeTruthy();
    expect(screen.getByText('Build finished').closest('li')?.className).toContain(
      'fkc-notification-center__item'
    );
  });

  it('marks unread items with data-fkc-unread and a visible New text, never colour alone', () => {
    render(<NotificationCenter items={items} />);
    const unread = screen.getByText('Build finished').closest('li')!;
    const read = screen.getByText('New comment').closest('li')!;
    expect(unread.hasAttribute('data-fkc-unread')).toBe(true);
    expect(read.hasAttribute('data-fkc-unread')).toBe(false);
    expect(screen.getAllByText('New')).toHaveLength(1);
  });

  it('size maps to data-fkc-size with md by default and sm when set', () => {
    const { rerender } = render(<NotificationCenter items={items} />);
    expect(screen.getByRole('region').getAttribute('data-fkc-size')).toBe('md');
    rerender(<NotificationCenter items={items} size="sm" />);
    expect(screen.getByRole('region').getAttribute('data-fkc-size')).toBe('sm');
  });
});

describe('NotificationCenter — item actions', () => {
  it('activating a button item calls onRead with its id', () => {
    const onRead = vi.fn();
    render(<NotificationCenter items={items} onRead={onRead} />);
    fireEvent.click(screen.getByRole('button', { name: /Build finished/ }));
    expect(onRead).toHaveBeenCalledWith('1');
  });

  it('an item with href is a link and still calls onRead', () => {
    const onRead = vi.fn();
    render(
      <NotificationCenter
        items={[{ id: '3', title: 'Open task', href: '/tasks/3' }]}
        onRead={onRead}
      />
    );
    const link = screen.getByRole('link', { name: /Open task/ });
    expect(link.getAttribute('href')).toBe('/tasks/3');
    fireEvent.click(link);
    expect(onRead).toHaveBeenCalledWith('3');
  });

  it('dismiss buttons are named from the message registry and report the id', () => {
    const onDismiss = vi.fn();
    render(<NotificationCenter items={items} onDismiss={onDismiss} />);
    const dismiss = screen.getByRole('button', { name: 'Dismiss Build finished' });
    expect(screen.getAllByRole('button', { name: /^Dismiss / })).toHaveLength(2);
    fireEvent.click(dismiss);
    expect(onDismiss).toHaveBeenCalledWith('1');
  });

  it('mark all as read calls onReadAll and is disabled when nothing is unread', () => {
    const onReadAll = vi.fn();
    const { rerender } = render(<NotificationCenter items={items} onReadAll={onReadAll} />);
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    expect(onReadAll).toHaveBeenCalledTimes(1);

    rerender(<NotificationCenter items={[items[1]!]} onReadAll={onReadAll} />);
    expect(
      (screen.getByRole('button', { name: 'Mark all as read' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});

describe('NotificationCenter — live announcements', () => {
  it('only newly added items are announced through a polite live region', () => {
    const { rerender } = render(<NotificationCenter items={[items[0]!]} />);
    const live = document.querySelector('[aria-live="polite"]')!;
    expect(live.className).toContain('fkc-notification-center__live');
    expect(live.textContent).toBe('');

    rerender(<NotificationCenter items={items} />);
    expect(live.textContent).toContain('New comment added');
    expect(live.textContent).not.toContain('Build finished added');
  });
});

describe('NotificationCenter — empty and scrolling', () => {
  it('shows the registry empty text, or the emptyText override', () => {
    const { rerender } = render(<NotificationCenter items={[]} />);
    expect(screen.getByText('No notifications')).toBeTruthy();
    rerender(<NotificationCenter items={[]} emptyText="All clear" />);
    expect(screen.getByText('All clear')).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('the list is focusable only when maxHeight makes it scroll', () => {
    const { rerender } = render(<NotificationCenter items={items} />);
    expect(screen.getByRole('list').getAttribute('tabindex')).toBeNull();

    rerender(<NotificationCenter items={items} maxHeight="12rem" />);
    const list = screen.getByRole('list');
    expect(list.getAttribute('tabindex')).toBe('0');
    expect(list.style.getPropertyValue('--fkc-notification-center-max-height')).toBe('12rem');
  });
});

describe('NotificationCenter — audit fixes', () => {
  it('a consumer aria-label wins over the label prop and the registry text', () => {
    render(<NotificationCenter label="Inbox" aria-label="Alerts" items={items} />);
    expect(screen.getByRole('region', { name: 'Alerts' })).toBeTruthy();
  });

  it('groups items by day with Today, Yesterday and date headers', () => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const older = new Date(today);
    older.setDate(today.getDate() - 8);

    render(
      <NotificationCenter
        label="Inbox"
        items={[
          { id: 'now', title: 'Now', date: today },
          { id: 'yesterday', title: 'Yesterday item', date: yesterday },
          { id: 'older', title: 'Older item', date: older }
        ]}
      />
    );

    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('Yesterday')).toBeTruthy();
    expect(screen.getByText(older.toLocaleDateString())).toBeTruthy();
    expect(document.querySelectorAll('.fkc-notification-center__group-label')).toHaveLength(3);
  });

  it('css: one time rule only, with sticky day headers', () => {
    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'notification-center.css'),
      'utf8'
    );
    expect(css.match(/\.fkc-notification-center__time\s*\{/g)).toHaveLength(1);
    expect(css).toContain('.fkc-notification-center__group-label');
    expect(css).toContain('position: sticky');
    expect(css).toContain('inset-block-start: 0');
  });

  it('dismissing hands focus to a neighbouring notification', async () => {
    const onDismiss = vi.fn();
    render(<NotificationCenter label="Inbox" items={items} onDismiss={onDismiss} />);
    const dismiss = screen.getByRole('button', { name: /dismiss build finished/i });
    dismiss.focus();
    fireEvent.click(dismiss);
    await Promise.resolve();
    expect(onDismiss).toHaveBeenCalledWith('1');
    expect(document.activeElement).not.toBe(document.body);
  });

  it('a modified click on a link is not reported as read', () => {
    const onRead = vi.fn();
    render(
      <NotificationCenter label="Inbox" items={[{ id: '9', title: 'Open me', href: '/n/9' }]} onRead={onRead} />
    );
    const link = screen.getByRole('link', { name: /open me/i });
    fireEvent.click(link, { ctrlKey: true });
    expect(onRead).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(onRead).toHaveBeenCalledWith('9');
  });

  it('keeps the announcement when the list re-renders without new items', () => {
    const { rerender } = render(<NotificationCenter label="Inbox" items={items} />);
    rerender(<NotificationCenter label="Inbox" items={[...items, { id: '3', title: 'Deploy done' }]} />);
    const live = document.querySelector('.fkc-notification-center__live') as HTMLElement;
    expect(live.textContent).toContain('Deploy done');
    rerender(<NotificationCenter label="Inbox" items={[...items, { id: '3', title: 'Deploy done' }]} />);
    expect(live.textContent).toContain('Deploy done');
  });
});

describe('NotificationCenter — customization contract', () => {
  it('applies size from provider defaults and lets a direct prop win', () => {
    const config = { components: { defaults: { NotificationCenter: { size: 'sm' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <NotificationCenter items={items} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('region').getAttribute('data-fkc-size')).toBe('sm');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <NotificationCenter items={items} size="md" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('region').getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts classNames.count on the count span', () => {
    const { container } = render(<NotificationCenter items={items} classNames={{ count: 'my-count' }} />);
    const count = container.querySelector('.fkc-notification-center__count')!;
    expect(count.className).toContain('my-count');
  });

  it('unstyled removes the base class but keeps the consumer className and data-*', () => {
    render(
      <NotificationCenter
        items={items}
        unstyled
        className="my-inbox"
        data-testid="inbox"
      />
    );
    const region = screen.getByTestId('inbox');
    expect(region.className).toBe('my-inbox');
    expect(region.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts style={{ marginTop: 4 }} on the root', () => {
    render(<NotificationCenter items={items} style={{ marginTop: 4 }} />);
    expect(screen.getByRole('region').style.marginTop).toBe('4px');
  });
});
