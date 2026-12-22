/**
 * Spec tests — Gantt (spec/components/Gantt.md; contract: src/Gantt/component.json)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { ForgeKCProvider } from '../src';
import { Gantt, type GanttTask } from '../src/entries/planning';
import { dayNumber } from '../src/Gantt/schedule';

// The view is anchored on the current date, so pin it to keep the fixtures meaningful.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-10T12:00:00'));
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const TASKS: GanttTask[] = [
  {
    id: 'a',
    name: 'Design',
    start: '2026-11-02',
    end: '2026-11-06',
    progress: 100,
    assignee: 'Ada Lovelace'
  },
  {
    id: 'b',
    name: 'Build',
    start: '2026-11-09',
    end: '2026-11-20',
    progress: 40,
    dependsOn: ['a'],
    assignee: 'Grace Hopper'
  },
  { id: 'c', name: 'Review', start: '2026-11-18', end: '2026-11-24', progress: 0, dependsOn: ['b'] }
];

const bar = (id: string) =>
  document.querySelector<HTMLElement>(`.fkc-gantt__bar[data-fkc-task="${id}"]`)!;
const chartRow = (id: string) =>
  document.querySelector<HTMLElement>(`.fkc-gantt__row[data-fkc-row="${id}"]`)!;
const details = () => screen.getByRole('dialog');
const bars = () => Array.from(document.querySelectorAll<HTMLElement>('.fkc-gantt__bar'));
const live = () => document.querySelector('.fkc-gantt__live') as HTMLElement;
const css = () =>
  readFileSync(path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'gantt.css'), 'utf8');

const rect = (width: number, height: number) =>
  ({
    width,
    height,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({})
  }) as DOMRect;

const mockWidth = (width: number) => {
  const track = document.querySelector('.fkc-gantt__track') as HTMLElement;
  track.getBoundingClientRect = () => rect(width, 120);
};

const mockBody = (width: number, height = 120) => {
  const body = document.querySelector('.fkc-gantt__body') as HTMLElement;
  body.getBoundingClientRect = () => rect(width, height);
};

describe('Gantt — bars and details (behaviour 1)', () => {
  it('draws one named button per task and no side table', () => {
    render(<Gantt label="Release plan" items={TASKS} />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(document.querySelector('.fkc-gantt__tablewrap')).toBeNull();
    expect(screen.getByRole('region', { name: 'Release plan' })).toBeTruthy();
    expect(bars()).toHaveLength(3);
    expect(bar('a').getAttribute('role')).toBe('button');
    expect(bar('a').getAttribute('aria-label')).toBe('Design. Nov 2 → 6');
  });

  it('has the default accessible name', () => {
    render(<Gantt items={TASKS} />);
    expect(screen.getByRole('region', { name: 'Project timeline' })).toBeTruthy();
  });

  it('opens the details of a task when its bar is clicked', () => {
    render(<Gantt items={TASKS} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(bar('b'));
    const panel = details();
    expect(within(panel).getByText('Build')).toBeTruthy();
    expect(within(panel).getByText('Nov 9, 2026 → Nov 20, 2026 · 12 days')).toBeTruthy();
    expect(within(panel).getByText('Grace Hopper')).toBeTruthy();
    expect(within(panel).getByText('40%')).toBeTruthy();
    expect(within(panel).getByText('Design')).toBeTruthy();
    expect(bar('b').getAttribute('aria-expanded')).toBe('true');
  });

  it('shows only the facts a task has', () => {
    render(<Gantt items={[{ id: 'x', name: 'Plain', start: '2026-11-02', end: '2026-11-02' }]} />);
    fireEvent.click(bar('x'));
    const terms = [...details().querySelectorAll('dt')].map((node) => node.textContent);
    expect(terms).toEqual(['Dates']);
  });

  it('closes with Escape and with a second click on the same bar', () => {
    render(<Gantt items={TASKS} />);
    fireEvent.click(bar('a'));
    expect(screen.queryByRole('dialog')).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(bar('a'));
    fireEvent.click(bar('a'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Enter and Space on a focused bar open its details', () => {
    render(<Gantt items={TASKS} />);
    bar('a').focus();
    fireEvent.keyDown(bar('a'), { key: 'Enter' });
    expect(screen.queryByRole('dialog')).not.toBeNull();
    fireEvent.keyDown(bar('a'), { key: ' ' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a task with href offers an Open link to that address', () => {
    render(<Gantt items={[{ ...TASKS[0]!, href: '/tasks/design' }]} />);
    fireEvent.click(bar('a'));
    const link = within(details()).getByRole('link', { name: 'Open' });
    expect(link.getAttribute('href')).toBe('/tasks/design');
  });

  it('without href, Open calls onOpen with the id and closes the details', () => {
    const onOpen = vi.fn();
    render(<Gantt items={TASKS} onOpen={onOpen} />);
    fireEvent.click(bar('b'));
    fireEvent.click(within(details()).getByRole('button', { name: 'Open' }));
    expect(onOpen).toHaveBeenCalledWith('b');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers no Open action when there is no href and no onOpen', () => {
    render(<Gantt items={TASKS} />);
    fireEvent.click(bar('a'));
    expect(within(details()).queryByRole('button', { name: 'Open' })).toBeNull();
    expect(within(details()).queryByRole('link')).toBeNull();
  });

  it('creates a dependency from the details popover', () => {
    const onDependencyCreate = vi.fn();
    render(<Gantt items={TASKS} onDependencyCreate={onDependencyCreate} />);
    fireEvent.click(bar('a'));

    fireEvent.click(within(details()).getByRole('combobox', { name: 'Depends on task' }));
    fireEvent.click(screen.getByRole('option', { name: 'Build' }));
    fireEvent.click(within(details()).getByRole('button', { name: 'Add dependency' }));

    expect(onDependencyCreate).toHaveBeenCalledWith({ from: 'a', to: 'b' });
  });

  it('a drag does not open the details, a plain click does', () => {
    render(<Gantt items={TASKS} onTaskChange={vi.fn()} />);
    mockWidth(700);
    fireEvent.pointerDown(bar('b'), { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(bar('b'), { button: 0, clientX: 200, pointerId: 1 });
    fireEvent.pointerUp(bar('b'), { button: 0, clientX: 200, pointerId: 1 });
    fireEvent.click(bar('b'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('names the overdue and critical flags in the details, in text', () => {
    render(
      <Gantt
        today="2026-11-27"
        showCritical
        items={[{ id: 'late', name: 'Late', start: '2026-11-02', end: '2026-11-06', progress: 0 }]}
      />
    );
    fireEvent.click(bar('late'));
    expect(within(details()).getByText('Overdue')).toBeTruthy();
    expect(within(details()).getByText('Critical')).toBeTruthy();
    expect(within(details()).getByText('Slack')).toBeTruthy();
  });
});

describe('Gantt — scales, header and dependencies (behaviour 2 and rule 13)', () => {
  it('positions bars by start and end on the chosen scale', () => {
    const { rerender } = render(
      <Gantt items={[TASKS[0]!]} scale="week" today="2026-11-04" />
    );
    let bar = bars()[0]!;
    expect(bar.style.getPropertyValue('--fkc-gantt-start')).toBe('0%');
    expect(parseFloat(bar.style.getPropertyValue('--fkc-gantt-width'))).toBeGreaterThan(0);

    rerender(<Gantt items={[TASKS[0]!]} scale="month" today="2026-11-04" />);
    bar = bars()[0]!;
    expect(bar.style.getPropertyValue('--fkc-gantt-start')).not.toBe('0%');
    expect(parseFloat(bar.style.getPropertyValue('--fkc-gantt-width'))).toBeGreaterThan(0);
  });

  it('draws one compact header row with the month above the day numbers', () => {
    render(<Gantt items={TASKS} scale="day" today="2026-11-20" />);
    expect(document.querySelectorAll('.fkc-gantt__header-row')).toHaveLength(2);
    expect(document.querySelector('[data-fkc-header="groups"] .fkc-gantt__group')!.textContent).toBe(
      'November 2026'
    );
    expect(document.querySelectorAll('[data-fkc-header="units"] .fkc-gantt__tick')).toHaveLength(23);
    expect(document.querySelector('.fkc-gantt__tick')!.textContent).toBe('M');
    expect(css()).toMatch(/--_header-h:\s*var\(--fkc-size-32\)/);
    expect(css()).toMatch(/\.fkc-gantt__header\s*\{[^}]*position:\s*sticky/);
  });

  it('keeps decorative drawing hidden but exposes the focusable, named bars', () => {
    render(<Gantt items={TASKS} today="2026-11-10" />);
    expect(document.querySelector('.fkc-gantt__timeline')!.getAttribute('aria-hidden')).toBeNull();
    // The body holds focusable bars, so it cannot carry aria-hidden; the decoration inside it can.
    expect(document.querySelector('.fkc-gantt__body')!.getAttribute('aria-hidden')).toBeNull();
    expect(document.querySelector('.fkc-gantt__deps')!.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.fkc-gantt__today')!.getAttribute('aria-hidden')).toBe('true');
    expect(bars()).toHaveLength(3);
    for (const bar of bars()) {
      expect(bar.tabIndex).toBe(0);
      expect(bar.getAttribute('aria-label')).toContain('→');
    }
    expect(document.querySelectorAll('.fkc-gantt__connector')).toHaveLength(2);
  });

  it('draws dependency connectors with rounded orthogonal corners and an arrowhead', () => {
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    proto.getBoundingClientRect = () => rect(980, 120);
    try {
      render(<Gantt items={TASKS} />);
      const svg = document.querySelector('.fkc-gantt__deps')!;
      const marker = svg.querySelector('marker')!;
      expect(marker.getAttribute('markerUnits')).toBe('userSpaceOnUse');
      for (const connector of svg.querySelectorAll('.fkc-gantt__connector')) {
        expect(connector.getAttribute('marker-end')).toBe(`url(#${marker.getAttribute('id')})`);
        expect(connector.getAttribute('d')).toMatch(/^M [\d.]+ [\d.]+ L /);
        expect(connector.getAttribute('d')).toContain(' Q ');
      }
    } finally {
      proto.getBoundingClientRect = original;
    }
    expect(css()).toMatch(
      /\.fkc-gantt__connector\s*\{[^}]*stroke:\s*color-mix\([^;]*60%[^;]*\);[^}]*stroke-width:\s*1\.5px/
    );
  });

  it('highlights the connectors of the hovered bar', () => {
    render(<Gantt items={TASKS} />);
    const chartRow = document.querySelector('.fkc-gantt__row[data-fkc-row="b"]') as HTMLElement;
    expect(document.querySelectorAll('.fkc-gantt__connector[data-fkc-active]')).toHaveLength(0);
    fireEvent.mouseOver(chartRow);
    expect(document.querySelectorAll('.fkc-gantt__connector[data-fkc-active]')).toHaveLength(2);
    fireEvent.mouseOut(chartRow);
    expect(document.querySelectorAll('.fkc-gantt__connector[data-fkc-active]')).toHaveLength(0);
  });

  it('switches the scale from the toolbar menu', () => {
    const onScaleChange = vi.fn();
    render(<Gantt items={TASKS} onScaleChange={onScaleChange} />);
    const trigger = screen.getByRole('button', { name: 'Scale: Week' });
    expect(trigger.textContent).toContain('Week');
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Month' }));
    expect(onScaleChange).toHaveBeenCalledWith('month');
    expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('month');
  });

  it('renders quarter and year scales', () => {
    const { rerender } = render(<Gantt items={TASKS} scale="quarter" />);
    expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('quarter');
    expect(document.querySelector('.fkc-gantt__group')!.textContent).toBe('2026');
    expect(document.querySelector('.fkc-gantt__tick')!.textContent).toBe('Q4');
    expect(bars()).toHaveLength(3);

    rerender(<Gantt items={TASKS} scale="year" />);
    expect(document.querySelector('.fkc-gantt__group')!.textContent).toBe('2020s');
    expect(document.querySelector('.fkc-gantt__tick')!.textContent).toBe('2026');
  });
});

describe('Gantt — bar anatomy (rule 14)', () => {
  it('has no progress element unless showProgress is set', () => {
    const { rerender } = render(<Gantt items={TASKS} />);
    expect(document.querySelector('.fkc-gantt__fill')).toBeNull();

    rerender(<Gantt items={TASKS} showProgress />);
    expect(
      bars()[0]!.querySelector<HTMLElement>('.fkc-gantt__fill')!.style.getPropertyValue(
        '--fkc-gantt-progress'
      )
    ).toBe('100%');
    expect(
      bars()[1]!.querySelector<HTMLElement>('.fkc-gantt__fill')!.style.getPropertyValue(
        '--fkc-gantt-progress'
      )
    ).toBe('40%');
  });

  it('draws white cards with a colour dot and the assignee initials', () => {
    render(<Gantt items={TASKS} />);
    const bar = bars()[0]!;
    expect(bar.querySelector('.fkc-gantt__dot')).not.toBeNull();
    expect(bar.querySelector('.fkc-gantt__label')!.textContent).toBe('Design');
    expect(bar.querySelector('.fkc-gantt__avatar')!.textContent).toBe('AL');
    const sheet = css();
    expect(sheet).toMatch(/\.fkc-gantt__bar\s*\{[^}]*background:\s*var\(--fkc-gantt-bg,\s*var\(--_bg\)\)/);
    expect(sheet).toMatch(
      /\.fkc-gantt__bar\s*\{[^}]*border-radius:\s*var\(--fkc-gantt-bar-radius,\s*var\(--_bar-radius\)\)/
    );
    expect(sheet).toMatch(/\.fkc-gantt__bar\s*\{[^}]*box-shadow:\s*var\(--fkc-shadow-sm\)/);
    expect(sheet).toMatch(/\.fkc-gantt__bar:hover[^{]*\{[^}]*box-shadow:\s*var\(--fkc-shadow-md\)/);
  });

  it('uses the task colour for the dot only, not for a tinted bar', () => {
    render(<Gantt items={[{ id: 't', name: 'Tinted', start: '2026-11-02', end: '2026-11-06', color: 4 }]} />);
    expect(bars()[0]!.style.getPropertyValue('--fkc-gantt-bar-bg')).toBe('var(--fkc-chart-4)');
    expect(css()).not.toContain('color-mix(in srgb, var(--fkc-gantt-bar-bg) 18%');
  });

  it('puts the label to the right of a bar that is too short to hold it', () => {
    render(
      <Gantt
        items={[{ id: 's', name: 'Very long task name', start: '2026-11-19', end: '2026-11-20' }]}
        scale="month"
      />
    );
    expect(document.querySelector('.fkc-gantt__bar .fkc-gantt__label')).toBeNull();
    expect(document.querySelector('.fkc-gantt__label--outside')!.textContent).toBe('Very long task name');
    expect(document.querySelector('.fkc-gantt__label--halo')).not.toBeNull();
    expect(css()).toMatch(
      /\.fkc-gantt__label--outside\s*\{[^}]*color:\s*var\(--fkc-color-text-muted\)/
    );
    expect(css()).toMatch(
      /\.fkc-gantt__label--halo\s*\{[^}]*background:\s*var\(--fkc-color-surface\)/
    );
  });

  it('draws a diamond and an outside label for a milestone', () => {
    const { rerender } = render(
      <Gantt items={[{ id: 'm', name: 'Launch', start: '2026-11-19', end: '2026-11-19' }]} scale="day" />
    );
    expect(document.querySelector('.fkc-gantt__milestone')).not.toBeNull();
    expect(document.querySelector('.fkc-gantt__diamond')).not.toBeNull();
    expect(document.querySelector('.fkc-gantt__label--outside')!.textContent).toBe('Launch');

    rerender(
      <Gantt
        items={[{ id: 'm', name: 'Launch', start: '2026-11-19', end: '2026-11-23', milestone: true }]}
        scale="day"
      />
    );
    expect(document.querySelector('.fkc-gantt__milestone')).not.toBeNull();
    expect(document.querySelector('.fkc-gantt__fill')).toBeNull();
  });

  it('reveals two resize handles and the dependency dot on the bar', () => {
    render(<Gantt items={TASKS} />);
    const bar = bars()[1]!;
    expect(bar.querySelectorAll('.fkc-gantt__handle')).toHaveLength(2);
    expect(bar.querySelector('.fkc-gantt__handle--start')).not.toBeNull();
    expect(bar.querySelector('.fkc-gantt__handle--end')).not.toBeNull();
    expect(bar.querySelector('.fkc-gantt__link')).not.toBeNull();
    expect(css()).toMatch(/\.fkc-gantt__bar:hover \.fkc-gantt__handle[^{]*\{[^}]*opacity:\s*1/);
  });
});

describe('Gantt — today (rule 13)', () => {
  it('marks today with a red circle and a 1.5px line, without a pill', () => {
    render(<Gantt items={TASKS} scale="day" today="2026-11-10" />);
    const marker = document.querySelector('.fkc-gantt__today-marker');
    expect(marker).not.toBeNull();
    expect(marker!.textContent).toBe('10');
    expect(document.querySelector('.fkc-gantt__today')).not.toBeNull();
    expect(document.querySelector('.fkc-gantt__today-pill')).toBeNull();
    expect(css()).toMatch(
      /\.fkc-gantt__today\s*\{[^}]*inline-size:\s*1\.5px;[^}]*background:\s*var\(--fkc-color-danger\)/
    );
    expect(css()).toMatch(
      /\.fkc-gantt__today-marker\s*\{[^}]*background:\s*var\(--fkc-color-danger\)/
    );
    expect(css()).toMatch(
      /\.fkc-gantt__today-marker\s*\{[^}]*inline-size:\s*var\(--fkc-size-20\)/
    );
    expect(css()).toMatch(
      /\.fkc-gantt__tick\[data-fkc-today\]\s*\{[^}]*color:\s*transparent/
    );
  });

  it('extends the span to a today outside the data, so the marker stays visible', () => {
    render(<Gantt items={TASKS} scale="day" today="2025-01-01" />);
    expect(document.querySelector('.fkc-gantt__today')).not.toBeNull();
    expect(document.querySelector('.fkc-gantt__today-marker')!.textContent).toBe('1');
  });
});

describe('Gantt — canvas, scroll and "+ New" row (rules 13 and 15)', () => {
  it('does not force a vertical scrollbar when the rows fit', () => {
    render(<Gantt items={TASKS} />);
    const scroll = document.querySelector('.fkc-gantt__scroll') as HTMLElement;
    expect(screen.getByRole('region').style.getPropertyValue('--fkc-gantt-max-height')).toBe('560px');
    expect(scroll).not.toBeNull();
    const sheet = css();
    expect(sheet).toMatch(/\.fkc-gantt__scroll\s*\{[^}]*overflow-x:\s*auto/);
    expect(sheet).toMatch(/\.fkc-gantt__scroll\s*\{[^}]*overflow-y:\s*auto/);
    expect(sheet).not.toMatch(/\.fkc-gantt__scroll[^{]*\{[^}]*overflow-y:\s*scroll/);
    expect(sheet).toMatch(/\.fkc-gantt__scroll\s*\{[^}]*max-block-size:/);
    expect(sheet).toMatch(/scrollbar-width:\s*thin/);
  });

  it('honours maxHeight and includes one "+ New" row in the canvas', () => {
    render(<Gantt items={TASKS} maxHeight={420} onCreate={vi.fn()} />);
    expect(screen.getByRole('region').style.getPropertyValue('--fkc-gantt-max-height')).toBe('420px');
    expect(css()).toMatch(/--_row-h:\s*var\(--fkc-size-40\)/);
    expect(css()).toMatch(
      /\.fkc-gantt__new\s*\{[^}]*block-size:\s*var\(--fkc-gantt-row-h,\s*var\(--_row-h\)\)/
    );
  });

  it('shows the "+ New" row only with onCreate and calls it on click', () => {
    const onCreate = vi.fn();
    const { rerender } = render(<Gantt items={TASKS} />);
    expect(document.querySelector('.fkc-gantt__new')).toBeNull();

    rerender(<Gantt items={TASKS} onCreate={onCreate} />);
    fireEvent.click(document.querySelector('.fkc-gantt__new')!);
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onCreate.mock.calls[0]).toHaveLength(0);
  });

  it('creates a draft task from a drag on empty canvas', () => {
    const onCreate = vi.fn();
    render(<Gantt items={TASKS} onCreate={onCreate} />);
    mockBody(700);
    const body = document.querySelector('.fkc-gantt__body') as HTMLElement;
    fireEvent.pointerDown(body, { button: 0, clientX: 100, clientY: 50, pointerId: 1 });
    expect(document.querySelector('.fkc-gantt__draft')).not.toBeNull();
    fireEvent.pointerMove(body, { button: 0, clientX: 200, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(body, { button: 0, clientX: 200, clientY: 50, pointerId: 1 });
    expect(onCreate).toHaveBeenCalledWith({ start: '2026-11-06', end: '2026-11-10' });
  });

  it('does not create a task from a click without dragging', () => {
    const onCreate = vi.fn();
    render(<Gantt items={TASKS} onCreate={onCreate} />);
    mockBody(700);
    const body = document.querySelector('.fkc-gantt__body') as HTMLElement;
    fireEvent.pointerDown(body, { button: 0, clientX: 100, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(body, { button: 0, clientX: 100, clientY: 50, pointerId: 1 });
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('shows a centred empty state with a hint', () => {
    render(<Gantt items={[]} />);
    expect(screen.getByText('No tasks')).toBeTruthy();
    expect(screen.getByText('Add a task to start planning.')).toBeTruthy();
    expect(document.querySelector('.fkc-gantt__empty')).not.toBeNull();
  });
});

describe('Gantt — keyboard (behaviour 3)', () => {
  it('walks the bars with ArrowUp, ArrowDown, Home and End', () => {
    render(<Gantt items={TASKS} />);
    bar('a').focus();
    fireEvent.keyDown(bar('a'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(bar('b'));
    fireEvent.keyDown(bar('b'), { key: 'End' });
    expect(document.activeElement).toBe(bar('c'));
    fireEvent.keyDown(bar('c'), { key: 'Home' });
    expect(document.activeElement).toBe(bar('a'));
    fireEvent.keyDown(bar('a'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(bar('a'));
  });

  it('mirrors the arrow direction under dir=rtl', () => {
    const onTaskChange = vi.fn();
    render(
      <div dir="rtl">
        <Gantt items={TASKS} onTaskChange={onTaskChange} />
      </div>
    );
    fireEvent.keyDown(bar('a'), { key: 'ArrowLeft' });
    expect(onTaskChange).toHaveBeenLastCalledWith('a', '2026-11-03', '2026-11-07');
  });

  it('a focused bar moves with the arrows and resizes with Shift or Alt', () => {
    const onTaskChange = vi.fn();
    render(<Gantt items={TASKS} onTaskChange={onTaskChange} />);
    const bar = bars()[0]!;
    bar.focus();
    expect(bar.tabIndex).toBe(0);

    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(onTaskChange).toHaveBeenLastCalledWith('a', '2026-11-03', '2026-11-07');
    fireEvent.keyDown(bar, { key: 'ArrowRight', shiftKey: true });
    expect(onTaskChange).toHaveBeenLastCalledWith('a', '2026-11-02', '2026-11-07');
    fireEvent.keyDown(bar, { key: 'ArrowRight', altKey: true });
    expect(onTaskChange).toHaveBeenLastCalledWith('a', '2026-11-03', '2026-11-06');
  });

  it('keeps the duration when a move snaps across a weekend', () => {
    const onTaskChange = vi.fn();
    render(
      <Gantt
        items={TASKS}
        onTaskChange={onTaskChange}
        calendar={{ workingDays: [1, 2, 3, 4, 5] }}
      />
    );
    const bar = bars()[0]!;
    bar.focus();

    // Monday → Sunday is not a working day, so the start snaps back to Friday.
    // The end must follow the same 4-day span instead of collapsing onto the start.
    fireEvent.keyDown(bar, { key: 'ArrowLeft' });
    expect(onTaskChange).toHaveBeenLastCalledWith('a', '2026-10-30', '2026-11-03');
  });

  it('rejects a resize whose end would fall before the start', () => {
    const onTaskChange = vi.fn();
    render(
      <Gantt
        items={[{ id: 'a', name: 'Solo', start: '2026-11-09', end: '2026-11-09' }]}
        onTaskChange={onTaskChange}
      />
    );
    fireEvent.keyDown(bar('a'), { key: 'ArrowLeft', shiftKey: true });
    expect(onTaskChange).not.toHaveBeenCalled();
    expect(live().textContent).toContain('End date must be on or after the start date');
  });
});

describe('Gantt — pointer (behaviour 4)', () => {
  it('dragging a bar snaps to days and shows a date tooltip', async () => {
    const onTaskChange = vi.fn();
    render(<Gantt items={TASKS} onTaskChange={onTaskChange} />);
    mockWidth(700);
    const bar = bars()[1]!;
    fireEvent.pointerDown(bar, { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(bar, { button: 0, clientX: 200, pointerId: 1 });
    await waitFor(() =>
      expect(bar.querySelector('.fkc-gantt__tooltip')!.textContent).toBe('Nov 13 → Nov 24 · 12 days')
    );
    fireEvent.pointerUp(bar, { button: 0, clientX: 200, pointerId: 1 });
    expect(onTaskChange).toHaveBeenLastCalledWith('b', '2026-11-13', '2026-11-24');
    expect(live().textContent).toContain('Build');
  });

  it('dragging the end edge resizes the end date', () => {
    const onTaskChange = vi.fn();
    render(<Gantt items={TASKS} onTaskChange={onTaskChange} />);
    mockWidth(700);
    const handle = bars()[1]!.querySelector('.fkc-gantt__handle--end') as HTMLElement;
    fireEvent.pointerDown(handle, { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { button: 0, clientX: 200, pointerId: 1 });
    fireEvent.pointerUp(handle, { button: 0, clientX: 200, pointerId: 1 });
    expect(onTaskChange).toHaveBeenLastCalledWith('b', '2026-11-09', '2026-11-24');
  });

  it('dragging the start edge resizes the start date', () => {
    const onTaskChange = vi.fn();
    render(<Gantt items={TASKS} onTaskChange={onTaskChange} />);
    mockWidth(700);
    const handle = bars()[1]!.querySelector('.fkc-gantt__handle--start') as HTMLElement;
    fireEvent.pointerDown(handle, { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { button: 0, clientX: 50, pointerId: 1 });
    fireEvent.pointerUp(handle, { button: 0, clientX: 50, pointerId: 1 });
    expect(onTaskChange).toHaveBeenLastCalledWith('b', '2026-11-07', '2026-11-20');
  });

  it('cannot resize the start past the end', () => {
    const onTaskChange = vi.fn();
    render(
      <Gantt
        items={[{ id: 'a', name: 'Solo', start: '2026-11-09', end: '2026-11-10' }]}
        onTaskChange={onTaskChange}
      />
    );
    mockWidth(700);
    const handle = bars()[0]!.querySelector('.fkc-gantt__handle--start') as HTMLElement;
    fireEvent.pointerDown(handle, { button: 0, clientX: 500, pointerId: 1 });
    fireEvent.pointerMove(handle, { button: 0, clientX: 900, pointerId: 1 });
    // The one-day preview must keep the resize handle in the DOM, or the drop never reaches the bar.
    expect(handle.isConnected).toBe(true);
    expect(bars()[0]!.querySelector('.fkc-gantt__handle--start')).not.toBeNull();
    fireEvent.pointerUp(handle, { button: 0, clientX: 900, pointerId: 1 });
    // The start snaps to the end instead of crossing it.
    expect(onTaskChange).toHaveBeenLastCalledWith('a', '2026-11-10', '2026-11-10');
  });

  it('dragging the round dot onto another bar adds a dependency', () => {
    const onTaskChange = vi.fn();
    render(<Gantt items={TASKS} onTaskChange={onTaskChange} />);
    const target = bars()[0]!;
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: () => target
    });
    const link = bars()[1]!.querySelector('.fkc-gantt__link') as HTMLElement;
    fireEvent.pointerDown(link, { button: 0, clientX: 300, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(link, { button: 0, clientX: 50, clientY: 50, pointerId: 1 });
    expect(onTaskChange).toHaveBeenCalledWith('a', '2026-11-02', '2026-11-06', ['b']);
  });

  it('hides the drag tooltip as soon as the pointer is released', async () => {
    const onTaskChange = vi.fn();
    render(<Gantt items={TASKS} onTaskChange={onTaskChange} />);
    mockWidth(700);
    const bar = bars()[1]!;
    fireEvent.pointerDown(bar, { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(bar, { button: 0, clientX: 200, pointerId: 1 });
    await waitFor(() => expect(bar.querySelector('.fkc-gantt__tooltip')).not.toBeNull());
    fireEvent.pointerUp(bar, { button: 0, clientX: 200, pointerId: 1 });
    expect(bar.querySelector('.fkc-gantt__tooltip')).toBeNull();
  });

  it('draws a temporary curve and calls onDependencyCreate with the ids', () => {
    const onDependencyCreate = vi.fn();
    render(<Gantt items={TASKS} onDependencyCreate={onDependencyCreate} />);
    const target = bars()[0]!;
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: () => target
    });
    const link = bars()[1]!.querySelector('.fkc-gantt__link') as HTMLElement;
    fireEvent.pointerDown(link, { button: 0, clientX: 300, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(link, { button: 0, clientX: 120, clientY: 40, pointerId: 1 });
    const draft = document.querySelector('.fkc-gantt__connector[data-fkc-draft]');
    expect(draft).not.toBeNull();
    expect(draft!.getAttribute('d')).toContain('C');
    fireEvent.pointerUp(link, { button: 0, clientX: 50, clientY: 50, pointerId: 1 });
    expect(onDependencyCreate).toHaveBeenCalledWith({ from: 'b', to: 'a' });
    expect(document.querySelector('.fkc-gantt__connector[data-fkc-draft]')).toBeNull();
    expect(live().textContent).toContain('Build now depends on Design');
  });

  it('a cancelled drag leaves nothing for the next pointer-up', () => {
    const onTaskChange = vi.fn();
    render(<Gantt items={TASKS} onTaskChange={onTaskChange} />);
    mockWidth(1000);
    const bar = bars()[0]!;
    fireEvent.pointerDown(bar, { clientX: 0, pointerId: 1, button: 0 });
    fireEvent.pointerCancel(bar, { pointerId: 1 });
    fireEvent.pointerUp(bar, { clientX: 400, pointerId: 1 });
    expect(onTaskChange).not.toHaveBeenCalled();
  });
});

describe('Gantt — toolbar and ghost controls (rule 5)', () => {
  it('shows Today, previous/next and the scale menu with ghost styling', () => {
    render(<Gantt items={TASKS} />);
    expect(screen.getByRole('button', { name: 'Today' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous period' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next period' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Scale: Week' }).textContent).toContain('Week');
    expect(screen.getByText('Project timeline')).toBeTruthy();
    const sheet = css();
    expect(sheet).toMatch(/\.fkc-gantt__tool\s*\{[^}]*background:\s*transparent/);
    expect(sheet).toMatch(/\.fkc-gantt__tool:hover\s*\{[^}]*background:\s*var\(--fkc-color-surface-sunken\)/);
    expect(sheet).toMatch(/--_toolbar-h:\s*var\(--fkc-size-44\)/);
  });

});

describe('Gantt — audit fixes', () => {
  it('does not announce a move or resize that nobody received', () => {
    render(<Gantt items={TASKS} />);
    fireEvent.keyDown(bar('a'), { key: 'ArrowRight' });
    fireEvent.keyDown(bar('a'), { key: 'ArrowRight', shiftKey: true });
    expect(live().textContent).toBe('');
  });

  it('css: bars show focus, forced colors handled, no strong stripes', () => {
    const sheet = css();
    expect(sheet).toContain('.fkc-gantt__bar:focus-visible');
    expect(sheet).toContain('@media (forced-colors: active)');
    expect(sheet).toMatch(
      /\.fkc-gantt__weekend\s*\{[^}]*background:\s*color-mix\(in srgb, var\(--fkc-color-surface-sunken\) 50%, transparent\)/
    );
    expect(sheet).toMatch(/\.fkc-gantt__row\s*\{[^}]*border-block-end:[^;]*50%, transparent/);
  });
});

/** GN5: one working component — the regressions found by using the page. */
describe('Gantt — functional page fixes (GN5)', () => {
  const mockScroll = (scrollWidth: number, clientWidth: number, left = 0) => {
    const scroll = document.querySelector('.fkc-gantt__scroll') as HTMLElement;
    Object.defineProperty(scroll, 'scrollWidth', { configurable: true, value: scrollWidth });
    Object.defineProperty(scroll, 'clientWidth', { configurable: true, value: clientWidth });
    scroll.scrollLeft = left;
    const scrollTo = vi.fn((options: ScrollToOptions) => {
      scroll.scrollLeft = options.left ?? 0;
    });
    Object.defineProperty(scroll, 'scrollTo', { configurable: true, value: scrollTo });
    return scrollTo;
  };

  const SPANNING_TASKS: GanttTask[] = [
    TASKS[0]!,
    { id: 'long', name: 'Build', start: '2026-11-09', end: '2026-12-18' }
  ];

  it('spans every month of a multi-month project on the month scale', () => {
    render(<Gantt items={SPANNING_TASKS} scale="month" today="2026-12-10" />);
    expect(Array.from(document.querySelectorAll('.fkc-gantt__tick')).map((tick) => tick.textContent)).toEqual([
      'Nov',
      'Dec'
    ]);
    expect(parseFloat(bars()[1]!.style.getPropertyValue('--fkc-gantt-width'))).toBeLessThan(100);
    expect(document.querySelector('.fkc-gantt__today')).not.toBeNull();
  });

  it('keeps the date in the middle of the viewport when the scale changes', () => {
    render(<Gantt items={SPANNING_TASKS} />);
    // On the week range (Nov 2 – Dec 20, 49 days), 75 % of 1400px is centred on Dec 9.
    const scrollTo = mockScroll(1400, 700, 700);
    fireEvent.click(screen.getByRole('button', { name: 'Scale: Week' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Month' }));

    expect(scrollTo).toHaveBeenCalledTimes(1);
    const left = scrollTo.mock.calls[0]![0].left as number;
    // The new month range is Nov 1 – Dec 31 (61 days); the same date must stay centred.
    const monthStart = dayNumber('2026-11-01')!;
    const expected = ((dayNumber('2026-12-09')! - monthStart + 0.5) / 61) * 1400 - 350;
    expect(left).toBeCloseTo(expected, 0);
  });

  it('Today resets the window and centres the real today date', () => {
    render(<Gantt items={SPANNING_TASKS} today="2026-11-20" />);
    const scrollTo = mockScroll(1400, 700, 900);
    fireEvent.click(screen.getByRole('button', { name: 'Next period' }));
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));

    expect(scrollTo).toHaveBeenCalledTimes(1);
    const left = scrollTo.mock.calls[0]![0].left as number;
    expect(left).toBeCloseTo(((18 + 0.5) / 49) * 1400 - 350, 0);
  });

  it('moves the bar and its connectors together during a drag', async () => {
    const onTaskChange = vi.fn();
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    proto.getBoundingClientRect = () => rect(700, 120);
    try {
      render(<Gantt items={TASKS} onTaskChange={onTaskChange} />);
      const bar = bars()[0]!;
      const start = bar.style.getPropertyValue('--fkc-gantt-start');
      const points = document.querySelector('.fkc-gantt__connector')!.getAttribute('data-fkc-points');
      fireEvent.pointerDown(bar, { button: 0, clientX: 100, pointerId: 1 });
      fireEvent.pointerMove(bar, { button: 0, clientX: 200, pointerId: 1 });
      await waitFor(() =>
        expect(bar.style.getPropertyValue('--fkc-gantt-start')).not.toBe(start)
      );
      expect(document.querySelector('.fkc-gantt__connector')!.getAttribute('data-fkc-points')).not.toBe(points);
      expect(bar.querySelector('.fkc-gantt__tooltip')).not.toBeNull();
      fireEvent.pointerUp(bar, { button: 0, clientX: 200, pointerId: 1 });
      expect(onTaskChange).toHaveBeenCalledWith('a', '2026-11-06', '2026-11-10');
    } finally {
      proto.getBoundingClientRect = original;
    }
  });

  it('names overdue tasks in text, not with colour alone', () => {
    render(
      <Gantt
        today="2026-11-27"
        items={[
          { id: 'late', name: 'Late', start: '2026-11-02', end: '2026-11-06', progress: 0 },
          { id: 'done', name: 'Done', start: '2026-11-02', end: '2026-11-06', progress: 100 }
        ]}
      />
    );
    expect(chartRow('late').getAttribute('data-fkc-overdue')).toBe('');
    expect(bar('late').getAttribute('aria-label')).toContain('Overdue');
    expect(bar('done').getAttribute('aria-label')).not.toContain('Overdue');
    expect(chartRow('done').getAttribute('data-fkc-overdue')).toBeNull();
  });

  it('puts the outside label on the empty side, away from the outgoing arrow', () => {
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    proto.getBoundingClientRect = () => rect(840, 200);
    try {
      render(
        <Gantt
          items={[
            { id: 'first', name: 'Earlier', start: '2026-11-02', end: '2026-11-06' },
            { id: 'p', name: 'Short', start: '2026-12-14', end: '2026-12-16' },
            { id: 's', name: 'Later', start: '2026-12-17', end: '2026-12-18', dependsOn: ['p'] }
          ]}
        />
      );
      const label = document.querySelector(
        '.fkc-gantt__row[data-fkc-row="p"] .fkc-gantt__label--outside'
      ) as HTMLElement;
      expect(label.getAttribute('data-fkc-placement')).toBe('before');
      expect(parseFloat(label.style.getPropertyValue('--fkc-gantt-label-max'))).toBeGreaterThan(100);
      expect(css()).toMatch(/\.fkc-gantt__label--left\s*\{[^}]*inset-inline-start:\s*auto/);
    } finally {
      proto.getBoundingClientRect = original;
    }
  });

  it('finds the dependency target even when another element covers the bar at drop', () => {
    const onDependencyCreate = vi.fn();
    render(<Gantt items={TASKS} onDependencyCreate={onDependencyCreate} />);
    const target = bars()[0]!;
    target.getBoundingClientRect = () => rect(100, 100);
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: () => document.body
    });
    const link = bars()[1]!.querySelector('.fkc-gantt__link') as HTMLElement;
    fireEvent.pointerDown(link, { button: 0, clientX: 300, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(link, { button: 0, clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(link, { button: 0, clientX: 50, clientY: 50, pointerId: 1 });
    expect(onDependencyCreate).toHaveBeenCalledWith({ from: 'b', to: 'a' });
  });

  it('shades a non-working weekend once, and a working weekend on the day scale', () => {
    const { rerender } = render(
      <Gantt items={TASKS} scale="day" calendar={{ workingDays: [1, 2, 3, 4, 5] }} />
    );
    expect(document.querySelectorAll('.fkc-gantt__off').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.fkc-gantt__weekend')).toHaveLength(0);

    rerender(<Gantt items={TASKS} scale="day" calendar={{ workingDays: [0, 1, 2, 3, 4, 5, 6] }} />);
    expect(document.querySelectorAll('.fkc-gantt__off')).toHaveLength(0);
    expect(document.querySelectorAll('.fkc-gantt__weekend').length).toBeGreaterThan(0);
  });

  it('spans the today line from under the header to the bottom of the canvas', () => {
    render(<Gantt items={TASKS} today="2026-11-10" />);
    const line = document.querySelector('.fkc-gantt__today')!;
    expect(line.parentElement).toBe(document.querySelector('.fkc-gantt__track'));
    expect(line.getAttribute('aria-hidden')).toBe('true');
    expect(css()).toMatch(
      /\.fkc-gantt__today\s*\{[^}]*inset-block:\s*var\(--fkc-gantt-header-h,\s*var\(--_header-h\)\) 0/
    );
  });

  it('keeps the sticky header and one chart row per task', () => {
    render(<Gantt items={TASKS} onCreate={vi.fn()} />);
    expect(document.querySelectorAll('.fkc-gantt__row')).toHaveLength(TASKS.length);
    const sheet = css();
    expect(sheet).toMatch(/\.fkc-gantt__header\s*\{[^}]*position:\s*sticky/);
    expect(sheet).not.toContain('fkc-gantt__table');
    expect(sheet).toContain('.fkc-gantt__bar:focus-visible');
    expect(sheet).toContain('box-shadow: var(--fkc-focus-ring)');
  });

  it('accepts an uncontrolled default scale and a caller filter bar in the toolbar', () => {
    render(
      <Gantt
        items={TASKS}
        defaultScale="day"
        filterBar={<input aria-label="Filter tasks" />}
      />
    );
    expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('day');
    expect(screen.getByRole('textbox', { name: 'Filter tasks' })).toBeTruthy();
    expect(document.querySelector('.fkc-gantt__filter-bar')).not.toBeNull();
  });
});

describe('Gantt — customization contract', () => {
  it('applies props from components.defaults.Gantt and lets an explicit prop win', () => {
    const config = { components: { defaults: { Gantt: { scale: 'day' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Gantt items={TASKS} />
      </ForgeKCProvider>
    );
    const root = screen.getByRole('region') as HTMLElement;
    expect(root.getAttribute('data-fkc-scale')).toBe('day');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Gantt items={TASKS} scale="month" />
      </ForgeKCProvider>
    );
    const explicit = screen.getByRole('region') as HTMLElement;
    expect(explicit.getAttribute('data-fkc-scale')).toBe('month');
  });

  it('puts classNames.root on the root and classNames.<part> on the parts', () => {
    render(
      <Gantt
        items={TASKS}
        className="root-class"
        classNames={{ root: 'named-root', toolbar: 'toolbar-class', bar: 'bar-class' }}
      />
    );
    const root = screen.getByRole('region') as HTMLElement;
    expect(root.className).toBe('fkc-gantt named-root root-class');
    expect((document.querySelector('.fkc-gantt__toolbar') as HTMLElement).className).toBe(
      'fkc-gantt__toolbar toolbar-class'
    );
    expect((document.querySelector('[data-fkc-task="a"]') as HTMLElement).className).toBe(
      'fkc-gantt__bar bar-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(<Gantt unstyled className="app-gantt" items={TASKS} />);
    const root = document.querySelector('div.app-gantt') as HTMLElement;
    expect(root.className).toBe('app-gantt');
    expect(root.getAttribute('role')).toBe('region');
    expect(root.hasAttribute('data-fkc-scale')).toBe(true);
    expect((document.querySelector('[data-fkc-task="a"]') as HTMLElement).className).toBe('');
    expect(document.querySelector('.fkc-gantt__toolbar')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Gantt
        items={TASKS}
        data-testid="gantt-root"
        style={{ width: '48rem' }}
        styles={{ bar: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('gantt-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('48rem');
    expect((document.querySelector('[data-fkc-task="a"]') as HTMLElement).style.color).toBe('red');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Gantt items={TASKS} color="#111111" background="--brand-bg" />);
    const root = screen.getByRole('region') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-gantt-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-gantt-bg')).toBe('var(--brand-bg)');
  });
});

describe('Gantt — ARIA validity', () => {
  it('a named, focusable bar has a role, so its aria-label is allowed', () => {
    render(<Gantt items={TASKS} label="Plan" />);
    const bars = document.querySelectorAll('.fkc-gantt__bar[data-fkc-task]');
    expect(bars.length).toBeGreaterThan(0);
    for (const bar of bars) {
      expect(bar.getAttribute('role')).toBe('button');
      expect(bar.getAttribute('aria-label')).toBeTruthy();
    }
  });
});
