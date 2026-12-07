/**
 * Spec tests — Scheduler month overflow / +N more popover (task SC1).
 */
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Scheduler, type SchedulerEvent } from '../src';

afterEach(cleanup);

const BUSY: SchedulerEvent[] = [9, 10, 11, 12].map((hour) => ({
  id: `e${hour}`,
  title: `Event ${hour}`,
  start: `2026-11-12T${String(hour).padStart(2, '0')}:00`,
  end: `2026-11-12T${String(hour + 1).padStart(2, '0')}:00`,
  ...(hour === 9 ? { color: '#ff0000' } : {})
}));

const renderMonth = (props: Partial<ComponentProps<typeof Scheduler>> = {}) =>
  render(
    <Scheduler
      defaultDate="2026-11-12"
      defaultView="month"
      locale="en-GB"
      events={BUSY}
      {...props}
    />
  );

const moreButton = () => screen.getByRole('button', { name: '+1 more' });
const dayCell = () => document.querySelector<HTMLElement>('[data-fkc-month-day="2026-11-12"]')!;

describe('Scheduler month overflow (SC1)', () => {
  it('shows three chips by default and counts the rest in a +N more button', () => {
    renderMonth();
    expect(document.querySelectorAll('.fkc-scheduler__chip')).toHaveLength(3);
    const more = moreButton();
    expect(more.tagName).toBe('BUTTON');
    expect(more.textContent).toBe('+1 more');
    expect(more.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('honours maxEventsPerDay for both the chips and the hidden count', () => {
    renderMonth({ maxEventsPerDay: 2 });
    expect(document.querySelectorAll('.fkc-scheduler__chip')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '+2 more' })).toBeTruthy();
  });

  it('clicking +N more opens a dialog titled with the day and listing every event', () => {
    renderMonth();
    fireEvent.click(moreButton());
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('.fkc-scheduler__popoverDay')?.textContent).toMatch(/12 November/);
    const items = dialog.querySelectorAll('[data-fkc-popover-event]');
    expect(items).toHaveLength(4);
    expect(items[0]?.textContent).toContain('Event 9');
    expect(items[0]?.textContent).toContain('09:00 – 10:00');
    expect(items[3]?.textContent).toContain('Event 12');
    expect((items[0] as HTMLElement).querySelector('.fkc-scheduler__popoverColour')).toBeTruthy();
    expect(
      ((items[0] as HTMLElement).querySelector('.fkc-scheduler__popoverColour') as HTMLElement).style
        .backgroundColor
    ).toBe('rgb(255, 0, 0)');
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('Enter opens the popover and Escape closes it and returns focus to +N more', () => {
    renderMonth();
    const more = moreButton();
    fireEvent.keyDown(more, { key: 'Enter' });
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelectorAll('[data-fkc-popover-event]')).toHaveLength(4);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(more);
  });

  it('the close button dismisses the popover and restores focus to +N more', () => {
    renderMonth();
    const more = moreButton();
    fireEvent.click(more);
    const close = within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' });
    fireEvent.click(close);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(more);
  });

  it('uses the same onEventOpen callback for events in the popover', () => {
    const onEventOpen = vi.fn();
    renderMonth({ onEventOpen });
    fireEvent.click(moreButton());
    const hidden = document.querySelector<HTMLElement>('[data-fkc-popover-event="e12"]')!;
    fireEvent.click(hidden);
    expect(onEventOpen).toHaveBeenCalledWith('e12');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('onMoreClick overrides the popover and receives the day', () => {
    const onMoreClick = vi.fn();
    renderMonth({ onMoreClick });
    fireEvent.click(moreButton());
    expect(onMoreClick).toHaveBeenCalledWith('2026-11-12');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the narrow-screen dots and count open the same day list', () => {
    renderMonth();
    const summary = within(dayCell()).getByRole('button', { name: /4 events/ });
    expect(summary.querySelectorAll('.fkc-scheduler__dot')).toHaveLength(4);
    fireEvent.click(summary);
    expect(screen.getByRole('dialog').querySelectorAll('[data-fkc-popover-event]')).toHaveLength(4);
  });

  it('tapping the day cell opens the same day list', () => {
    renderMonth();
    fireEvent.click(dayCell());
    expect(screen.getByRole('dialog').querySelectorAll('[data-fkc-popover-event]')).toHaveLength(4);
  });

  it('a chip still opens its event instead of the day list', () => {
    const onEventOpen = vi.fn();
    renderMonth({ onEventOpen });
    fireEvent.click(document.querySelector<HTMLElement>('[data-fkc-event="e9"]')!);
    expect(onEventOpen).toHaveBeenCalledWith('e9');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Scheduler — multi-day and out-of-hours events', () => {
  it('renders a multi-day event on every day it covers and skips events outside visible hours', async () => {
    const { Scheduler } = await import('../src');
    const { render } = await import('@testing-library/react');
    const { container } = render(
      <Scheduler
        view="week"
        date="2026-11-12"
        dayStartHour={8}
        dayEndHour={20}
        events={[
          { id: 'trip', title: 'Trip', start: '2026-11-12T09:00', end: '2026-11-14T17:00' },
          { id: 'early', title: 'Early', start: '2026-11-11T06:00', end: '2026-11-11T07:00' }
        ]}
      />
    );
    const text = container.textContent ?? '';
    expect((text.match(/Trip/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(text).not.toContain('Early');
  });
});
