import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
// user-event is in the pnpm store through Storybook; import it from the hoisted store
// so no manifest or lockfile changes are needed.
import userEvent from '../../../node_modules/.pnpm/node_modules/@testing-library/user-event';
import { FilterBar, useFilteredData, type FilterField, type FilterState } from '../src';
import { Gantt, type GanttTask } from '../src/entries/planning';
import { dayNumber } from '../src/Gantt/schedule';

afterEach(cleanup);

type Scale = 'day' | 'week' | 'month' | 'quarter' | 'year';

const TASKS: GanttTask[] = [
  { id: 'a', name: 'Design', start: '2026-11-02', end: '2026-11-06', progress: 100 },
  { id: 'b', name: 'Build', start: '2026-11-09', end: '2026-11-20', progress: 40, dependsOn: ['a'] },
  { id: 'c', name: 'Review', start: '2026-11-18', end: '2026-11-24', progress: 0, dependsOn: ['b'] }
];

const ticks = () =>
  Array.from(document.querySelectorAll('.fkc-gantt__ticks .fkc-gantt__tick')).map((tick) => tick.textContent);

const choose = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name: /^Scale:/ }));
  fireEvent.click(screen.getByRole('menuitemradio', { name }));
};

const mockScroll = (scrollWidth: number, clientWidth: number) => {
  const scroll = document.querySelector('.fkc-gantt__scroll') as HTMLElement;
  Object.defineProperty(scroll, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(scroll, 'clientWidth', { configurable: true, value: clientWidth });
  const scrollTo = vi.fn((options: ScrollToOptions) => {
    scroll.scrollLeft = options.left ?? 0;
  });
  Object.defineProperty(scroll, 'scrollTo', { configurable: true, value: scrollTo });
  return scrollTo;
};

describe('Gantt toolbar — Today', () => {
  it('centres the real today date when the data is far in the past', () => {
    render(
      <Gantt
        tasks={[{ id: 'old', name: 'Archive', start: '2020-01-06', end: '2020-02-10' }]}
        today="2026-11-28"
      />
    );
    const scrollTo = mockScroll(100000, 700);
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));

    expect(document.querySelector('.fkc-gantt__today-marker')).not.toBeNull();
    expect(scrollTo).toHaveBeenCalledTimes(1);
    // The range now reaches past today, so the marker can really sit at the viewport centre.
    const marker = document.querySelector('.fkc-gantt__today') as HTMLElement;
    const percent = parseFloat(marker.style.getPropertyValue('--fkc-gantt-start')) / 100;
    const expected = percent * 100000 - 350;
    expect(scrollTo.mock.calls[0]![0].left as number).toBeCloseTo(expected, 0);
  });

  it('moves the scroll position back to today after Next', () => {
    render(<Gantt tasks={TASKS} today="2026-11-20" />);
    const scrollTo = mockScroll(1400, 700);
    fireEvent.click(screen.getByRole('button', { name: 'Next period' }));
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});

describe('Gantt toolbar — scale', () => {
  it('draws the header unit of every scale when picked from the menu', () => {
    render(<Gantt tasks={TASKS} today="2026-11-20" />);
    expect(ticks().slice(0, 3)).toEqual(['2', '9', '16']);

    choose('Day');
    expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('day');
    expect(ticks().slice(0, 3)).toEqual(['M', 'T', 'W']);

    choose('Month');
    expect(ticks()).toEqual(['Nov']);

    choose('Quarter');
    expect(ticks()).toEqual(['Q4']);

    choose('Year');
    expect(ticks()).toEqual(['2026']);

    choose('Week');
    expect(ticks().slice(0, 3)).toEqual(['2', '9', '16']);
  });

  it('calls onScaleChange and keeps the given scale until the parent updates it', () => {
    const onScaleChange = vi.fn();
    render(<Gantt tasks={TASKS} scale="week" onScaleChange={onScaleChange} today="2026-11-20" />);
    choose('Month');
    expect(onScaleChange).toHaveBeenCalledWith('month');
    expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('week');
  });

  it('redraws the header when a controlled parent stores the new scale', () => {
    function Parent() {
      const [scale, setScale] = useState<Scale>('week');
      return <Gantt tasks={TASKS} today="2026-11-20" scale={scale} onScaleChange={setScale} />;
    }
    render(<Parent />);
    choose('Quarter');
    expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('quarter');
    expect(ticks()).toEqual(['Q4']);
  });
});

describe('Gantt toolbar — Previous and Next', () => {
  it('move the view by one unit of the current scale', () => {
    render(<Gantt tasks={TASKS} today="2026-11-20" />);
    fireEvent.click(screen.getByRole('button', { name: 'Next period' }));
    expect(ticks().slice(0, 2)).toEqual(['9', '16']);
    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }));
    expect(ticks().slice(0, 2)).toEqual(['2', '9']);

    choose('Day');
    fireEvent.click(screen.getByRole('button', { name: 'Next period' }));
    expect(ticks()[0]).toBe('T');

    choose('Month');
    fireEvent.click(screen.getByRole('button', { name: 'Next period' }));
    expect(ticks()).toEqual(['Dec']);
    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }));
    expect(ticks()).toEqual(['Nov']);
  });
});

describe('Gantt toolbar — New and filter bar', () => {
  it('"+ New" opens the table, adds a row and focuses it', () => {
    function Parent() {
      const [list, setList] = useState<GanttTask[]>(TASKS);
      return (
        <Gantt
          tasks={list}
          today="2026-11-20"
          onTaskCreate={() =>
            setList((current) => [
              ...current,
              { id: `new-${current.length}`, name: 'New task', start: '2026-11-20', end: '2026-11-20' }
            ])
          }
        />
      );
    }
    render(<Parent />);
    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(document.querySelector('.fkc-gantt__new')!);

    expect(screen.getByRole('table')).toBeTruthy();
    const added = document.querySelector<HTMLElement>('[data-fkc-task="new-3"]');
    expect(added).not.toBeNull();
    expect(document.activeElement).toBe(added);
  });

  it('shows the caller filter bar and draws only the tasks it is given', () => {
    render(<Gantt tasks={TASKS.slice(0, 1)} showTable filterBar={<div>Filter panel</div>} today="2026-11-20" />);
    expect(screen.getByText('Filter panel')).toBeTruthy();
    expect(document.querySelectorAll('.fkc-gantt__task')).toHaveLength(1);
    expect(document.querySelectorAll('.fkc-gantt__bar')).toHaveLength(1);
  });
});

/** The same toolbar, driven by @testing-library/user-event's real click sequence. */
describe('Gantt toolbar — real clicks', () => {
  const PAST: GanttTask[] = [{ id: 'old', name: 'Old work', start: '2024-11-04', end: '2024-11-15' }];
  const SPAN: GanttTask[] = [
    { id: 'a', name: 'Design', start: '2026-11-02', end: '2026-11-20' },
    { id: 'b', name: 'Build', start: '2026-12-01', end: '2027-02-10', dependsOn: ['a'] },
    { id: 'c', name: 'Launch', start: '2027-02-12', end: '2027-02-12', milestone: true }
  ];
  const userTicks = () =>
    Array.from(document.querySelectorAll('.fkc-gantt__tick')).map((tick) => tick.textContent ?? '');
  const userScroll = (scrollWidth: number, clientWidth: number, left = 0) => {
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
  const userChoose = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
    await user.click(screen.getByRole('button', { name: /^Scale:/ }));
    await user.click(screen.getByRole('menuitemradio', { name: label }));
  };

  it(
    'Today centres a date far outside the data range and leaves the marker visible',
    async () => {
      const user = userEvent.setup();
      render(<Gantt tasks={PAST} today="2026-11-28" scale="day" />);
      const scrollTo = userScroll(80_000, 800, 2_000);
      await user.click(screen.getByRole('button', { name: 'Today' }));
      const marker = document.querySelector('.fkc-gantt__today') as HTMLElement;
      expect(marker).not.toBeNull();
      expect(document.querySelector('.fkc-gantt__today-marker')).not.toBeNull();
      const percent = parseFloat(marker.style.getPropertyValue('--fkc-gantt-start')) / 100;
      expect(Math.max(...scrollTo.mock.calls.map((call) => Number(call[0].left)))).toBeCloseTo(
        percent * 80_000 - 400,
        0
      );
    },
    30_000
  );

  it(
    'each scale renders its own header unit and new bar geometry',
    async () => {
      const user = userEvent.setup();
      render(<Gantt tasks={SPAN} />);
      const geometry = new Set<string>();
      const firstBarStyle = () =>
        (document.querySelector('.fkc-gantt__bar') as HTMLElement).getAttribute('style') ?? '';

      expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('week');
      expect(userTicks()[0]).toMatch(/^\d+$/);
      geometry.add(firstBarStyle());
      await userChoose(user, 'Day');
      expect(userTicks()[0]).toMatch(/^[SMTWTFS]$/);
      geometry.add(firstBarStyle());
      await userChoose(user, 'Month');
      expect(userTicks()).toContain('Nov');
      expect(userTicks()).toContain('Feb');
      geometry.add(firstBarStyle());
      await userChoose(user, 'Quarter');
      expect(userTicks()).toContain('Q4');
      expect(userTicks()).toContain('Q1');
      geometry.add(firstBarStyle());
      await userChoose(user, 'Year');
      expect(userTicks()).toContain('2026');
      expect(userTicks()).toContain('2027');
      geometry.add(firstBarStyle());
      expect(geometry.size).toBe(5);
    },
    30_000
  );

  it(
    'Previous and Next move the window by one unit of the current scale',
    async () => {
      const user = userEvent.setup();
      render(<Gantt tasks={SPAN} defaultScale="month" />);
      expect(userTicks()[0]).toBe('Nov');
      await user.click(screen.getByRole('button', { name: 'Next period' }));
      expect(userTicks()[0]).toBe('Dec');
      await user.click(screen.getByRole('button', { name: 'Previous period' }));
      expect(userTicks()[0]).toBe('Nov');
      cleanup();
      render(<Gantt tasks={SPAN} defaultScale="day" />);
      const weekday = userTicks()[0];
      await user.click(screen.getByRole('button', { name: 'Next period' }));
      expect(userTicks()[0]).not.toBe(weekday);
      expect(userTicks()[0]).toMatch(/^[SMTWTFS]$/);
      await user.click(screen.getByRole('button', { name: 'Previous period' }));
      expect(userTicks()[0]).toBe(weekday);
    },
    30_000
  );

  it(
    'scale is controlled and uncontrolled: the callback always fires',
    async () => {
      const user = userEvent.setup();
      const onScaleChange = vi.fn();
      const { unmount } = render(
        <Gantt tasks={SPAN} scale="week" onScaleChange={onScaleChange} />
      );
      await userChoose(user, 'Month');
      expect(onScaleChange).toHaveBeenCalledWith('month');
      expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('week');
      unmount();
      render(<Gantt tasks={SPAN} defaultScale="week" />);
      await userChoose(user, 'Month');
      expect(screen.getByRole('region').getAttribute('data-fkc-scale')).toBe('month');
    },
    30_000
  );

  it(
    'a scale change keeps the date in the middle of the viewport centred',
    async () => {
      const user = userEvent.setup();
      render(<Gantt tasks={SPAN} />);
      const scrollTo = userScroll(1_400, 700, 700);
      const units = Number(
        (document.querySelector('.fkc-gantt__track') as HTMLElement).style.getPropertyValue(
          '--fkc-gantt-units'
        )
      );
      const centerDay = dayNumber('2026-11-02')! + Math.round(((700 + 350) / 1_400) * units);
      await userChoose(user, 'Month');
      const nextUnits = Number(
        (document.querySelector('.fkc-gantt__track') as HTMLElement).style.getPropertyValue(
          '--fkc-gantt-units'
        )
      );
      const expected = ((centerDay - dayNumber('2026-11-01')! + 0.5) / nextUnits) * 1_400 - 350;
      const left = scrollTo.mock.calls[scrollTo.mock.calls.length - 1]![0].left as number;
      expect(left).toBeCloseTo(expected, 0);
    },
    30_000
  );

  it(
    'Hide table removes the pane and the toggle shows it again',
    async () => {
      const user = userEvent.setup();
      render(<Gantt tasks={SPAN} />);
      expect(screen.queryByRole('table')).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Show table' }));
      expect(screen.getByRole('table')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Hide table' }));
      expect(screen.queryByRole('table')).toBeNull();
    },
    30_000
  );

  it(
    'Filter opens the field menu and filters the rows the caller passes in',
    async () => {
      const user = userEvent.setup();
      const fields: FilterField[] = [
        { id: 'name', label: 'Task', type: 'text', get: (task: GanttTask) => task.name }
      ];
      function Host() {
        const [filters, setFilters] = useState<FilterState>({ search: '', filters: [] });
        const visible = useFilteredData(SPAN, fields, filters);
        return (
          <Gantt
            tasks={visible}
            showTable
            filterBar={
              <FilterBar
                aria-label="Filter tasks"
                fields={fields}
                value={filters}
                onChange={setFilters}
                count={visible.length}
              />
            }
          />
        );
      }
      render(<Host />);
      expect(document.querySelectorAll('.fkc-gantt__task')).toHaveLength(3);
      await user.click(screen.getByRole('button', { name: 'Filter' }));
      expect(screen.getByRole('menu')).toBeTruthy();
      await user.click(screen.getByRole('menuitem', { name: 'Task' }));
      expect(screen.getByRole('group', { name: 'Filter tasks' }).getAttribute('data-fkc-active')).toBe(
        'true'
      );
      await user.type(screen.getByRole('textbox', { name: 'Value' }), 'Build');
      await waitFor(() => expect(document.querySelectorAll('.fkc-gantt__task')).toHaveLength(1));
      expect(document.querySelector('.fkc-gantt__task')!.textContent).toContain('Build');
    },
    30_000
  );

  it(
    'New adds a task row and focuses its name',
    async () => {
      const user = userEvent.setup();
      function Host() {
        const [tasks, setTasks] = useState<GanttTask[]>(SPAN);
        return (
          <Gantt
            tasks={tasks}
            showTable
            onTaskCreate={() =>
              setTasks((current) => [
                ...current,
                { id: 'new', name: 'New task', start: '2027-02-15', end: '2027-02-19' }
              ])
            }
          />
        );
      }
      render(<Host />);
      await user.click(screen.getByRole('button', { name: 'New' }));
      await waitFor(() => expect(document.querySelectorAll('.fkc-gantt__task')).toHaveLength(4));
      expect(document.activeElement?.textContent).toContain('New task');
    },
    30_000
  );
});
