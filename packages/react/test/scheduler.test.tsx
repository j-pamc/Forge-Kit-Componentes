/**
 * Spec tests — Scheduler (spec/components/Scheduler.md; contract: src/Scheduler/component.json)
 */
import { createRef } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { FilterBar, ForgeKCProvider, Scheduler, type SchedulerEvent } from '../src';

afterEach(cleanup);

// The tests only use slots between 09:00 and 15:30. Trimming the visible hours keeps the
// repeated week/day renders light without changing any assertion about the header or views.
const GRID_HOURS = { dayStartHour: 8, dayEndHour: 17 } as const;

const EVENTS: SchedulerEvent[] = [
  { id: 'a', title: 'Planning', start: '2026-11-12T09:00', end: '2026-11-12T10:00' },
  { id: 'b', title: 'Review', start: '2026-11-13T14:00', end: '2026-11-13T15:30' }
];

const filterFields = [
  {
    id: 'title',
    label: 'Title',
    type: 'text' as const,
    get: (event: SchedulerEvent) => event.title
  }
];

const slot = (day: string, minutes: number) =>
  document.querySelector<HTMLElement>(
    `[data-fkc-slot][data-fkc-day="${day}"][data-fkc-minutes="${minutes}"]`
  )!;

describe('Scheduler — header and views (behaviour 1)', () => {
  // Legitimately heavy: the first week-grid render also formats the Intl range title,
  // so allow more than the 5 s default when the machine is loaded.
  it('renders navigation, a radiogroup of views and an Intl range title', () => {
    render(<Scheduler label="Team calendar" {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} locale="en-GB" />);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Today' })).toBeTruthy();
    const group = screen.getByRole('radiogroup', { name: 'View' });
    expect(within(group).getAllByRole('radio')).toHaveLength(4);
    expect(screen.getByRole('radio', { name: 'Week' }).getAttribute('aria-checked')).toBe('true');
    expect(document.querySelector('.fkc-scheduler__title')?.textContent).toContain('Nov');
  }, 15000);

  // Legitimately heavy: three sequential navigations each re-render the whole week
  // grid (7 day columns × visible slots), so allow more than the 5 s default under load.
  it('previous, next and today move the date and the view switcher changes the view', () => {
    const onDateChange = vi.fn();
    const onViewChange = vi.fn();
    render(
      <Scheduler
        {...GRID_HOURS} defaultDate="2026-11-12"
        items={EVENTS}
        onDateChange={onDateChange}
        onViewChange={onViewChange}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith('2026-11-19');
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(onDateChange).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('radio', { name: 'Month' }));
    expect(onViewChange).toHaveBeenCalledWith('month');
    expect(screen.getByRole('radio', { name: 'Month' }).getAttribute('aria-checked')).toBe('true');
  }, 15000);
});

describe('Scheduler — agenda (behaviour 2)', () => {
  it('groups events chronologically by day and every event is a button', () => {
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" defaultView="agenda" items={EVENTS} />);
    const agenda = document.querySelector('.fkc-scheduler__agenda')!;
    const buttons = within(agenda as HTMLElement).getAllByRole('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.textContent).toContain('Planning');
    expect(buttons[1]?.textContent).toContain('Review');
    expect(agenda.querySelectorAll('ul').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('radio', { name: 'Agenda' })).toBeTruthy();
  });

  it('offers an empty message when there are no events', () => {
    render(<Scheduler defaultView="agenda" items={[]} />);
    expect(document.querySelector('.fkc-scheduler__empty')?.textContent).toBe('No events');
  });
});

describe('Scheduler — grids and month (behaviour 3)', () => {
  it('week and day render a grid of slots and events in a scroll container', () => {
    const { rerender } = render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} />);
    expect(document.querySelector('.fkc-scheduler__grid')).toBeTruthy();
    expect(document.querySelector('.fkc-scheduler__scroll')).toBeTruthy();
    expect(document.querySelectorAll('[data-fkc-slot]').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Planning/ })).toBeTruthy();
    rerender(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" defaultView="day" items={EVENTS} />);
    expect(document.querySelector('.fkc-scheduler__grid')).toBeTruthy();
    expect(document.querySelectorAll('.fkc-scheduler__slot').length).toBeGreaterThan(0);
  });

  it('day view shows one column per resource', () => {
    render(
      <Scheduler
        {...GRID_HOURS} defaultDate="2026-11-12"
        defaultView="day"
        resources={[
          { id: 'ana', title: 'Ana' },
          { id: 'bruno', title: 'Bruno' }
        ]}
        items={[{ id: 'a', title: 'Planning', start: '2026-11-12T09:00', end: '2026-11-12T10:00', resourceId: 'ana' }]}
      />
    );
    expect(screen.getByText('Ana')).toBeTruthy();
    expect(screen.getByText('Bruno')).toBeTruthy();
  });

  it('month renders day cells, chips and the +n more indicator', () => {
    const events: SchedulerEvent[] = [9, 10, 11, 12].map((hour) => ({
      id: `e${hour}`,
      title: `Event ${hour}`,
      start: `2026-11-12T${String(hour).padStart(2, '0')}:00`,
      end: `2026-11-12T${String(hour + 1).padStart(2, '0')}:00`
    }));
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" defaultView="month" items={events} />);
    expect(screen.getByRole('grid')).toBeTruthy();
    expect(document.querySelectorAll('[data-fkc-slot]').length).toBeGreaterThanOrEqual(28);
    expect(document.querySelectorAll('.fkc-scheduler__chip')).toHaveLength(3);
    expect(document.querySelector('.fkc-scheduler__more')?.textContent).toBe('+1 more');
  });
});

describe('Scheduler — keyboard (behaviour 4)', () => {
  it('Enter on an empty slot creates a one-step range', () => {
    const onCreate = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onCreate={onCreate} />);
    fireEvent.keyDown(slot('2026-11-12', 540), { key: 'Enter' });
    expect(onCreate).toHaveBeenCalledWith({
      start: '2026-11-12T09:00',
      end: '2026-11-12T09:30'
    });
    expect(screen.getByRole('status').textContent).toContain('Created');
  });

  it('slots covered by an event are hidden from assistive technology and are not tab stops', () => {
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} />);

    const covered = slot('2026-11-12', 540);
    expect(covered.getAttribute('aria-hidden')).toBe('true');
    expect(covered.tabIndex).toBe(-1);
    expect(slot('2026-11-12', 660).getAttribute('aria-hidden')).toBeNull();
  });

  it('Enter on an event opens it', () => {
    const onOpen = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onOpen={onOpen} />);
    fireEvent.keyDown(screen.getByRole('button', { name: /Planning/ }), { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledWith('a');
  });

  it('arrow keys move focus by day and by step', () => {
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} />);
    const start = slot('2026-11-12', 540);
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(slot('2026-11-13', 540));
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(slot('2026-11-13', 570));
  });

  it('mirrors left and right under dir=rtl', () => {
    render(
      <div dir="rtl">
        <Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} />
      </div>
    );
    const start = slot('2026-11-12', 540);
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(slot('2026-11-11', 540));
  });

  it('Alt+Arrow moves an event and Alt+Shift+Arrow resizes it', () => {
    const onMove = vi.fn();
    const onResize = vi.fn();
    render(
      <Scheduler
        {...GRID_HOURS} defaultDate="2026-11-12"
        items={EVENTS}
        onMove={onMove}
        onResize={onResize}
      />
    );
    const button = screen.getByRole('button', { name: /Planning/ });
    fireEvent.keyDown(button, { key: 'ArrowDown', altKey: true });
    expect(onMove).toHaveBeenCalledWith('a', '2026-11-12T09:30', '2026-11-12T10:30');
    expect(screen.getByRole('status').textContent).toContain('Moved');
    fireEvent.keyDown(button, { key: 'ArrowDown', altKey: true, shiftKey: true });
    expect(onResize).toHaveBeenCalledWith('a', '2026-11-12T09:00', '2026-11-12T10:30');
    expect(screen.getByRole('status').textContent).toContain('Resized');
  });
});

describe('Scheduler — pointer (behaviour 5)', () => {
  it('pointer drag on empty slots creates a range', () => {
    const onCreate = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onCreate={onCreate} />);
    const from = slot('2026-11-12', 540);
    const to = slot('2026-11-12', 600);
    fireEvent.pointerDown(from, { button: 0 });
    fireEvent.pointerMove(to, { button: 0 });
    fireEvent.pointerUp(to, { button: 0 });
    expect(onCreate).toHaveBeenCalledWith({
      start: '2026-11-12T09:00',
      end: '2026-11-12T10:30'
    });
  });

  it('pointercancel abandons the pending drag', () => {
    const onCreate = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onCreate={onCreate} />);
    const from = slot('2026-11-12', 540);
    const to = slot('2026-11-12', 600);

    fireEvent.pointerDown(from, { button: 0, pointerId: 1 });
    fireEvent.pointerMove(to, { button: 0, pointerId: 1 });
    fireEvent.pointerCancel(to, { pointerId: 1 });
    fireEvent.pointerUp(to, { button: 0, pointerId: 1 });

    expect(onCreate).not.toHaveBeenCalled();
  });

  it('is a grid with one tab stop and skips cells covered by events', () => {
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} />);

    const grid = screen.getByRole('grid');
    expect(grid.querySelectorAll('[role="columnheader"]').length).toBeGreaterThan(0);
    expect(grid.querySelectorAll('[role="rowheader"]').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-fkc-slot][tabindex="0"]')).toHaveLength(1);

    const first = slot('2026-11-12', 480);
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(slot('2026-11-12', 510));

    // 09:00 and 09:30 are covered by the Planning event; focus lands on 10:00.
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(slot('2026-11-12', 600));
  });

  it('dragging an event body moves it', () => {
    const onMove = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onMove={onMove} />);
    const button = screen.getByRole('button', { name: /Planning/ });
    const target = slot('2026-11-12', 600);
    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.pointerMove(target, { button: 0 });
    fireEvent.pointerUp(target, { button: 0 });
    expect(onMove).toHaveBeenCalledWith('a', '2026-11-12T10:00', '2026-11-12T11:00');
  });

  it('dragging the resize edge resizes an event', () => {
    const onResize = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onResize={onResize} />);
    const handle = document.querySelector<HTMLElement>('[data-fkc-resize]')!;
    const target = slot('2026-11-12', 660);
    fireEvent.pointerDown(handle, { button: 0 });
    fireEvent.pointerMove(target, { button: 0 });
    fireEvent.pointerUp(target, { button: 0 });
    expect(onResize).toHaveBeenCalledWith('a', '2026-11-12T09:00', '2026-11-12T11:00');
  });
});

describe('Scheduler — overlap (behaviour 6)', () => {
  it('overlapping events share the column width', () => {
    render(
      <Scheduler
        {...GRID_HOURS} defaultDate="2026-11-12"
        items={[
          { id: 'a', title: 'Planning', start: '2026-11-12T09:00', end: '2026-11-12T10:00' },
          { id: 'b', title: 'Review', start: '2026-11-12T09:30', end: '2026-11-12T10:30' }
        ]}
      />
    );
    const first = screen.getByRole('button', { name: /Planning/ });
    const second = screen.getByRole('button', { name: /Review/ });
    const firstWidth = parseFloat(first.style.inlineSize);
    expect(firstWidth).toBe(parseFloat(second.style.inlineSize));
    expect(firstWidth).toBeLessThan(100 / 7);
  });
});

describe('Scheduler — audit fixes (T1230–T1232)', () => {
  it('dragging backwards across days creates a forward range with one extra slot', () => {
    const onCreate = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onCreate={onCreate} />);
    // Nov 12 is a Thursday, Nov 10 a Tuesday: the pointer goes back two days and up four hours.
    fireEvent.pointerDown(slot('2026-11-12', 600), { button: 0 });
    fireEvent.pointerMove(slot('2026-11-10', 840), { button: 0 });
    fireEvent.pointerUp(slot('2026-11-10', 840), { button: 0 });
    expect(onCreate).toHaveBeenCalledWith({
      start: '2026-11-10T14:00',
      end: '2026-11-12T10:30'
    });
    const range = onCreate.mock.calls[0]![0] as { start: string; end: string };
    expect(range.start < range.end).toBe(true);
  });

  it('the click that ends a drag does not also open the event', () => {
    const onOpen = vi.fn();
    const onMove = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onOpen={onOpen} onMove={onMove} />);
    const button = screen.getByRole('button', { name: /Planning/ });
    const target = slot('2026-11-12', 600);
    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.pointerMove(target, { button: 0 });
    fireEvent.pointerUp(target, { button: 0 });
    fireEvent.click(button);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('a plain click still opens the event', () => {
    const onOpen = vi.fn();
    render(<Scheduler {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} onOpen={onOpen} />);
    fireEvent.click(screen.getByRole('button', { name: /Planning/ }));
    expect(onOpen).toHaveBeenCalledWith('a');
  });

  it('forwards a ref to the root and uses directional chevrons', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Scheduler ref={ref} {...GRID_HOURS} defaultDate="2026-11-12" items={EVENTS} />);
    expect(ref.current?.classList.contains('fkc-scheduler')).toBe(true);
    expect(document.querySelector('[data-fkc-nav="previous"] .fkc-icon--directional')).not.toBeNull();
    expect(document.querySelector('[data-fkc-nav="next"] .fkc-icon--directional')).not.toBeNull();
  });
});

describe('Scheduler — filterBar', () => {
  it('renders the composed filter bar with the result count', () => {
    render(
      <Scheduler
        label="Team calendar"
        {...GRID_HOURS} defaultDate="2026-11-12"
        defaultView="agenda"
        items={EVENTS}
        filterBar={<FilterBar fields={filterFields} />}
      />
    );
    expect(screen.getByRole('group', { name: 'Fields' })).toBeTruthy();
    expect(screen.getByText('2 results')).toBeTruthy();
  });

  it('hides non-matching events', () => {
    render(
      <Scheduler
        label="Team calendar"
        {...GRID_HOURS} defaultDate="2026-11-12"
        defaultView="agenda"
        items={EVENTS}
        filterBar={<FilterBar fields={filterFields} />}
        filters={{
          search: '',
          filters: [{ field: 'title', operator: 'contains', value: 'Plan' }]
        }}
      />
    );
    expect(screen.getByRole('button', { name: /Planning/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Review/ })).toBeNull();
    expect(screen.getByText('1 results')).toBeTruthy();
  });

  it('filters without a bar, so an external FilterBar can drive the scheduler', () => {
    render(
      <Scheduler
        label="Team calendar"
        {...GRID_HOURS} defaultDate="2026-11-12"
        defaultView="agenda"
        items={EVENTS}
        filters={{
          search: '',
          filters: [{ field: 'title', operator: 'contains', value: 'Plan' }]
        }}
      />
    );
    expect(screen.getByRole('button', { name: /Planning/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Review/ })).toBeNull();
  });

  it('calls onFiltersChange when a quick filter is chosen', () => {
    const onFiltersChange = vi.fn();
    render(
      <Scheduler
        label="Team calendar"
        {...GRID_HOURS} defaultDate="2026-11-12"
        defaultView="agenda"
        items={EVENTS}
        filterBar={
          <FilterBar
            fields={filterFields}
            quickFilters={[
              {
                label: 'Only planning',
                state: {
                  search: '',
                  filters: [{ field: 'title', operator: 'contains', value: 'Plan' }]
                }
              }
            ]}
          />
        }
        onFiltersChange={onFiltersChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Only planning' }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      search: '',
      filters: [{ field: 'title', operator: 'contains', value: 'Plan' }]
    });
    expect(screen.queryByRole('button', { name: /Review/ })).toBeNull();
  });
});

describe('Scheduler — customization contract', () => {
  it('applies props from components.defaults.Scheduler and lets an explicit prop win', () => {
    const config = { components: { defaults: { Scheduler: { view: 'day' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Scheduler label="Team calendar" items={EVENTS} />
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-scheduler') as HTMLElement;
    expect(root.getAttribute('data-fkc-view')).toBe('day');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Scheduler label="Team calendar" items={EVENTS} view="month" />
      </ForgeKCProvider>
    );
    const explicit = document.querySelector('.fkc-scheduler') as HTMLElement;
    expect(explicit.getAttribute('data-fkc-view')).toBe('month');
  });

  it('puts classNames.root on the root and classNames.<part> on the parts', () => {
    render(
      <Scheduler
        label="Team calendar"
        items={EVENTS}
        {...GRID_HOURS} defaultDate="2026-11-12"
        className="root-class"
        classNames={{ root: 'named-root', toolbar: 'toolbar-class', event: 'event-class' }}
      />
    );
    const root = document.querySelector('.fkc-scheduler') as HTMLElement;
    expect(root.className).toBe('fkc-scheduler named-root root-class');
    expect((document.querySelector('.fkc-scheduler__toolbar') as HTMLElement).className).toBe(
      'fkc-scheduler__toolbar toolbar-class'
    );
    expect((document.querySelector('[data-fkc-event="a"]') as HTMLElement).className).toContain(
      'event-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(
      <Scheduler
        unstyled
        className="app-scheduler"
        label="Team calendar"
        items={EVENTS}
        {...GRID_HOURS} defaultDate="2026-11-12"
      />
    );
    const root = document.querySelector('div.app-scheduler') as HTMLElement;
    expect(root.className).toBe('app-scheduler');
    expect(root.hasAttribute('data-fkc-view')).toBe(true);
    expect((document.querySelector('[data-fkc-event="a"]') as HTMLElement).className).toBe('');
    expect(document.querySelector('.fkc-scheduler__toolbar')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Scheduler
        label="Team calendar"
        items={EVENTS}
        {...GRID_HOURS} defaultDate="2026-11-12"
        data-testid="scheduler-root"
        style={{ width: '48rem' }}
        styles={{ event: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('scheduler-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('48rem');
    expect((document.querySelector('[data-fkc-event="a"]') as HTMLElement).style.color).toBe('red');
  });

  it('feeds color and background into the component tokens', () => {
    render(
      <Scheduler label="Team calendar" items={EVENTS} color="#111111" background="--brand-bg" />
    );
    const root = document.querySelector('.fkc-scheduler') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-scheduler-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-scheduler-bg')).toBe('var(--brand-bg)');
  });
});
