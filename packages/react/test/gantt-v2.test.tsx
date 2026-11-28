/**
 * Spec tests — Gantt rules 8 to 12 (spec/components/Gantt.md): calendar, critical path, conflicts and cycles,
 * splitter and DragSession bar drags.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { Gantt, type GanttTask } from '../src/entries/planning';
import * as main from '../src';

afterEach(cleanup);

const TASKS: GanttTask[] = [
  { id: 'a', name: 'Design', start: '2026-11-16', end: '2026-11-18' },
  { id: 'b', name: 'Build', start: '2026-11-19', end: '2026-11-24', dependsOn: ['a'] },
  { id: 'c', name: 'Docs', start: '2026-11-19', end: '2026-11-19', dependsOn: ['a'] },
  { id: 'd', name: 'Release', start: '2026-11-25', end: '2026-11-25', dependsOn: ['b', 'c'] }
];
const week = { workingDays: [1, 2, 3, 4, 5] };

const row = (id: string) => document.querySelector<HTMLTableRowElement>(`.fkc-gantt__task[data-fkc-task="${id}"]`)!;
const bars = () => Array.from(document.querySelectorAll<HTMLElement>('.fkc-gantt__bar'));
const mockWidth = (width: number) => {
  const track = document.querySelector('.fkc-gantt__track') as HTMLElement;
  track.getBoundingClientRect = () =>
    ({ width, height: 100, top: 0, left: 0, right: width, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
};

describe('Gantt — entry', () => {
  it('lives in the planning entry and no longer in the main entry (ADR-0006)', () => {
    expect(typeof Gantt).toBe('object');
    expect((main as Record<string, unknown>).Gantt).toBeUndefined();
  });
});

describe('Gantt — critical path (rules 9 and 10)', () => {
  it('marks nothing and adds no Slack column by default', () => {
    render(<Gantt showTable tasks={TASKS} calendar={week} />);
    expect(document.querySelectorAll('[data-fkc-critical]')).toHaveLength(0);
    expect(screen.queryByRole('columnheader', { name: 'Slack' })).toBeNull();
    expect(screen.queryByRole('img', { name: 'Critical' })).toBeNull();
  });

  it('showCritical marks the critical bars and rows with a visible text, and adds the Slack column', () => {
    render(<Gantt showTable tasks={TASKS} calendar={week} showCritical />);
    expect(bars().filter((bar) => bar.hasAttribute('data-fkc-critical'))).toHaveLength(3);
    expect(row('a').hasAttribute('data-fkc-critical')).toBe(true);
    expect(row('c').hasAttribute('data-fkc-critical')).toBe(false);
    expect(within(row('b')).getByRole('img', { name: 'Critical' })).toBeTruthy();
    expect(within(row('c')).queryByRole('img', { name: 'Critical' })).toBeNull();
    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers).toContain('Slack');
    const slackIndex = headers.indexOf('Slack');
    expect(within(row('c')).getAllByRole('cell')[slackIndex]!.textContent).toBe('3');
    expect(within(row('b')).getAllByRole('cell')[slackIndex]!.textContent).toBe('0');
  });

  it('the slack column alone computes slack without marking critical tasks', () => {
    render(<Gantt showTable tasks={TASKS} calendar={week} columns={['name', 'slack']} />);
    expect(document.querySelectorAll('[data-fkc-critical]')).toHaveLength(0);
    expect(within(row('c')).getAllByRole('cell')[1]!.textContent).toBe('3');
  });

  it('flags a task that starts before its predecessor ends, in text', () => {
    render(
      <Gantt
        showTable
        showCritical
        calendar={week}
        tasks={[
          { id: 'a', name: 'A', start: '2026-11-16', end: '2026-11-20' },
          { id: 'b', name: 'B', start: '2026-11-18', end: '2026-11-19', dependsOn: ['a'] }
        ]}
      />
    );
    expect(row('b').hasAttribute('data-fkc-conflict')).toBe(true);
    expect(within(row('b')).getByRole('img', { name: 'Starts before a predecessor ends' })).toBeTruthy();
    expect(row('a').hasAttribute('data-fkc-conflict')).toBe(false);
  });

  it('a dependency cycle shows the cycle text and marks nothing critical', () => {
    render(
      <Gantt
        showTable
        showCritical
        tasks={[
          { id: 'a', name: 'A', start: '2026-11-16', end: '2026-11-17', dependsOn: ['b'] },
          { id: 'b', name: 'B', start: '2026-11-18', end: '2026-11-19', dependsOn: ['a'] }
        ]}
      />
    );
    expect(screen.getByText('The dependencies form a cycle, so no critical path is shown')).toBeTruthy();
    expect(document.querySelectorAll('[data-fkc-critical]')).toHaveLength(0);
  });
});

describe('Gantt — calendar (rule 8)', () => {
  it('shades the weekends on the day scale, and nothing without a calendar', () => {
    const { rerender } = render(<Gantt tasks={TASKS} scale="day" calendar={week} />);
    expect(document.querySelectorAll('.fkc-gantt__off').length).toBeGreaterThan(0);
    rerender(<Gantt tasks={TASKS} scale="day" />);
    expect(document.querySelectorAll('.fkc-gantt__off')).toHaveLength(0);
  });

  it('holidays are shaded too, and the month scale draws no shading', () => {
    const { rerender } = render(<Gantt tasks={TASKS} scale="day" calendar={{ holidays: ['2026-11-17'] }} />);
    expect(document.querySelectorAll('.fkc-gantt__off')).toHaveLength(1);
    rerender(<Gantt tasks={TASKS} scale="month" calendar={week} />);
    expect(document.querySelectorAll('.fkc-gantt__off')).toHaveLength(0);
  });

  it('the shading is hidden from assistive technology, while bars stay reachable', () => {
    render(<Gantt tasks={TASKS} scale="day" calendar={week} />);
    expect(document.querySelector('.fkc-gantt__off')!.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.fkc-gantt__bar')!.getAttribute('aria-hidden')).toBeNull();
  });

  it('keyboard moves and resizes skip non-working days in the arrow direction', () => {
    const onTaskChange = vi.fn();
    const task: GanttTask = { id: 'w', name: 'Weekend', start: '2026-11-13', end: '2026-11-13' };
    render(<Gantt showTable scale="day" tasks={[task]} calendar={week} onTaskChange={onTaskChange} />);
    fireEvent.keyDown(row('w'), { key: 'ArrowRight', altKey: true });
    expect(onTaskChange).toHaveBeenLastCalledWith('w', '2026-11-16', '2026-11-16');
    fireEvent.keyDown(row('w'), { key: 'ArrowRight', altKey: true, shiftKey: true });
    expect(onTaskChange).toHaveBeenLastCalledWith('w', '2026-11-13', '2026-11-16');
    fireEvent.keyDown(row('w'), { key: 'ArrowLeft', altKey: true });
    expect(onTaskChange).toHaveBeenLastCalledWith('w', '2026-11-12', '2026-11-12');
  });

  it('pointer drags and resizes land on working days instead of the weekend', () => {
    const onTaskChange = vi.fn();
    const task: GanttTask = { id: 'w', name: 'Weekend', start: '2026-11-13', end: '2026-11-16' };
    render(<Gantt scale="day" tasks={[task]} calendar={week} onTaskChange={onTaskChange} />);
    mockWidth(1000);
    const units = document.querySelectorAll('.fkc-gantt__tick').length;
    const step = 1000 / units;
    const bar = bars()[0]!;
    fireEvent.pointerDown(bar, { button: 0, clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(bar, { button: 0, clientX: step, pointerId: 1 });
    fireEvent.pointerUp(bar, { button: 0, clientX: step, pointerId: 1 });
    expect(onTaskChange).toHaveBeenLastCalledWith('w', '2026-11-16', '2026-11-17');
    const handle = bar.querySelector('.fkc-gantt__handle--end') as HTMLElement;
    fireEvent.pointerDown(handle, { button: 0, clientX: 0, pointerId: 2 });
    fireEvent.pointerMove(handle, { button: 0, clientX: step, pointerId: 2 });
    fireEvent.pointerUp(handle, { button: 0, clientX: step, pointerId: 2 });
    expect(onTaskChange).toHaveBeenLastCalledWith('w', '2026-11-13', '2026-11-17');
  });
});

describe('Gantt — splitter (rule 11)', () => {
  it('puts a labelled separator between the table and the timeline', () => {
    render(<Gantt showTable tasks={TASKS} />);
    const separator = screen.getByRole('separator', { name: 'Resize table and timeline' });
    expect(separator.getAttribute('aria-valuenow')).toBe('35');
    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(Number(separator.getAttribute('aria-valuenow'))).toBeGreaterThan(35);
  });

  it('has no separator without the table', () => {
    render(<Gantt tasks={TASKS} showTable={false} />);
    expect(screen.queryByRole('separator')).toBeNull();
    expect(document.querySelector('.fkc-gantt__timeline')).not.toBeNull();
  });

  it('texts.splitter names the separator', () => {
    render(<Gantt showTable tasks={TASKS} texts={{ splitter: 'Mais tabela' }} />);
    expect(screen.getByRole('separator', { name: 'Mais tabela' })).toBeTruthy();
  });
});

describe('Gantt — DragSession bar drags (rule 12)', () => {
  it('a press that never moves 3 px changes nothing', () => {
    const onTaskChange = vi.fn();
    render(<Gantt tasks={TASKS} onTaskChange={onTaskChange} scale="day" />);
    mockWidth(1000);
    const bar = bars()[0]!;
    fireEvent.pointerDown(bar, { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: 101, pointerId: 1 });
    fireEvent.pointerUp(bar, { clientX: 101, pointerId: 1 });
    expect(onTaskChange).not.toHaveBeenCalled();
  });

  it('a drag moves the bar by whole days and announces it', () => {
    const onTaskChange = vi.fn();
    render(<Gantt tasks={TASKS} onTaskChange={onTaskChange} scale="day" />);
    mockWidth(1000);
    const bar = bars()[0]!;
    const units = document.querySelectorAll('.fkc-gantt__tick').length;
    fireEvent.pointerDown(bar, { button: 0, clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: (1000 / units) * 2, pointerId: 1 });
    fireEvent.pointerUp(bar, { clientX: (1000 / units) * 2, pointerId: 1 });
    expect(onTaskChange).toHaveBeenCalledWith('a', '2026-11-18', '2026-11-20');
    expect(document.querySelector('.fkc-gantt__live')!.textContent).toContain('Design moved to');
  });

  it('dragging marks the bar and a pointer cancel drops the drag', () => {
    const onTaskChange = vi.fn();
    render(<Gantt tasks={TASKS} onTaskChange={onTaskChange} scale="day" />);
    mockWidth(1000);
    const bar = bars()[0]!;
    fireEvent.pointerDown(bar, { button: 0, clientX: 0, pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: 300, pointerId: 1 });
    expect(bar.hasAttribute('data-fkc-dragging')).toBe(true);
    fireEvent.pointerCancel(bar, { pointerId: 1 });
    expect(bar.hasAttribute('data-fkc-dragging')).toBe(false);
    fireEvent.pointerUp(bar, { clientX: 300, pointerId: 1 });
    expect(onTaskChange).not.toHaveBeenCalled();
  });
});

describe('Gantt — Notion timeline on top of the calendar (rules 9, 13 and 16)', () => {
  it('keeps one bar colour for critical tasks, including milestones', () => {
    render(<Gantt tasks={TASKS} calendar={week} showCritical scale="day" />);
    const critical = bars().filter((bar) => bar.hasAttribute('data-fkc-critical'));
    expect(critical).toHaveLength(3);
    for (const bar of critical) {
      expect(bar.style.getPropertyValue('--fkc-gantt-bar-bg')).toBe('');
    }
    expect(document.querySelector('.fkc-gantt__milestone[data-fkc-critical]')).not.toBeNull();
  });

  it('shades weekends without a calendar and shades them once when the calendar closes them', () => {
    const { rerender } = render(<Gantt tasks={TASKS} scale="day" />);
    expect(document.querySelectorAll('.fkc-gantt__weekend').length).toBeGreaterThan(0);
    expect(document.querySelector('.fkc-gantt__weekend')!.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelectorAll('.fkc-gantt__off')).toHaveLength(0);
    rerender(<Gantt tasks={TASKS} scale="day" calendar={week} />);
    // The off-day layer already covers Saturday and Sunday: no second, darker stripe.
    expect(document.querySelectorAll('.fkc-gantt__weekend')).toHaveLength(0);
    expect(document.querySelectorAll('.fkc-gantt__off').length).toBeGreaterThan(0);
  });

  it('points dependency connectors at their successors with rounded orthogonal corners', () => {
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    proto.getBoundingClientRect = () =>
      ({ width: 980, height: 160, top: 0, left: 0, right: 980, bottom: 160, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    try {
      render(<Gantt tasks={TASKS} scale="day" today="2026-11-20" />);
      const svg = document.querySelector('.fkc-gantt__deps')!;
      const marker = svg.querySelector('marker')!;
      expect(svg.querySelectorAll('.fkc-gantt__connector')).toHaveLength(4);
      for (const connector of svg.querySelectorAll('.fkc-gantt__connector')) {
        expect(connector.getAttribute('marker-end')).toBe(`url(#${marker.getAttribute('id')})`);
        expect(connector.getAttribute('d')).toContain(' Q ');
      }
    } finally {
      proto.getBoundingClientRect = original;
    }
    expect(document.querySelector('.fkc-gantt__today-marker')!.textContent).toBe('20');
    expect(document.querySelector('.fkc-gantt__today')).not.toBeNull();
  });

  it('the "+ New" row closes the canvas when onTaskCreate is given', () => {
    const onTaskCreate = vi.fn();
    const { rerender } = render(<Gantt tasks={TASKS} />);
    expect(document.querySelector('.fkc-gantt__new')).toBeNull();
    rerender(<Gantt tasks={TASKS} onTaskCreate={onTaskCreate} />);
    fireEvent.click(document.querySelector('.fkc-gantt__new')!);
    expect(onTaskCreate).toHaveBeenCalledTimes(1);
  });
});

/** The ten tasks of Gantt.stories.tsx, repeated here so the route test uses the documented plan. */
const STORY_TASKS: GanttTask[] = [
  { id: 'research', name: 'Research and interviews', start: '2026-11-02', end: '2026-11-06', progress: 100, color: 1, assignee: 'Maya Chen' },
  { id: 'spec', name: 'Product spec', start: '2026-11-09', end: '2026-11-13', progress: 80, color: 2, assignee: 'Maya Chen', dependsOn: ['research'] },
  { id: 'design', name: 'Visual design', start: '2026-11-09', end: '2026-11-18', progress: 60, color: 3, assignee: 'Leo Martins', dependsOn: ['research'] },
  { id: 'prototype', name: 'Interactive prototype', start: '2026-11-16', end: '2026-11-24', progress: 30, color: 4, assignee: 'Leo Martins', dependsOn: ['design'] },
  { id: 'api', name: 'API contract', start: '2026-11-16', end: '2026-11-20', progress: 50, color: 5, assignee: 'Priya Nair', dependsOn: ['spec'] },
  { id: 'frontend', name: 'Frontend build', start: '2026-11-23', end: '2026-12-04', progress: 20, color: 6, assignee: 'Sam Okafor', dependsOn: ['prototype', 'api'] },
  { id: 'docs', name: 'Docs and release notes', start: '2026-11-30', end: '2026-12-08', progress: 10, color: 8, assignee: 'Noah Kim', dependsOn: ['api'] },
  { id: 'qa', name: 'QA and accessibility', start: '2026-12-02', end: '2026-12-09', progress: 0, color: 7, assignee: 'Rina Sato', dependsOn: ['frontend'] },
  { id: 'launch', name: 'Launch', start: '2026-12-11', end: '2026-12-11', milestone: true, color: 'success', assignee: 'Maya Chen', dependsOn: ['qa', 'docs'] },
  { id: 'retro', name: 'Retrospective', start: '2026-12-14', end: '2026-12-15', color: 2, assignee: 'Sam Okafor', dependsOn: ['launch'] }
];

const dayIndex = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year!, month! - 1, day!) / 86_400_000;
};

/** The week-scale window the component builds around the story tasks. */
const storyWindow = () => {
  const days = STORY_TASKS.flatMap((task) => [dayIndex(task.start), dayIndex(task.end)]);
  const first = Math.min(...days);
  const last = Math.max(...days);
  const mondayOffset = (new Date(first * 86_400_000).getUTCDay() + 6) % 7;
  const sundayOffset = 6 - ((new Date(last * 86_400_000).getUTCDay() + 6) % 7);
  const start = first - mondayOffset;
  const end = last + sundayOffset;
  return { start, total: end - start + 1 };
};

const segmentHitsRect = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  rect: { x1: number; x2: number; y1: number; y2: number }
) => {
  const shrink = 0.5;
  const x1 = rect.x1 + shrink;
  const x2 = rect.x2 - shrink;
  const y1 = rect.y1 + shrink;
  const y2 = rect.y2 - shrink;
  if (x1 >= x2 || y1 >= y2) return false;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const p = [-dx, dx, -dy, dy];
  const q = [from.x - x1, x2 - from.x, from.y - y1, y2 - from.y];
  let enter = 0;
  let exit = 1;
  for (let index = 0; index < 4; index += 1) {
    if (Math.abs(p[index]!) < 1e-9) {
      if (q[index]! < 0) return false;
    } else {
      const t = q[index]! / p[index]!;
      if (p[index]! < 0) {
        if (t > exit) return false;
        if (t > enter) enter = t;
      } else {
        if (t < enter) return false;
        if (t < exit) exit = t;
      }
    }
  }
  return enter < exit;
};

describe('Gantt — GN4 Notion polish', () => {
  it('routes the story connectors through the row gaps without crossing a bar', () => {
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    const width = 980;
    const height = STORY_TASKS.length * 40;
    proto.getBoundingClientRect = () =>
      ({ width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    try {
      render(<Gantt tasks={STORY_TASKS} scale="week" />);
      const window = storyWindow();
      const rowHeight = height / STORY_TASKS.length;
      const xOf = (day: number) => ((day - window.start) / window.total) * width;
      const bars = STORY_TASKS.map((task, index) => {
        const center = (index + 0.5) * rowHeight;
        return {
          x1: xOf(dayIndex(task.start)),
          x2: xOf(dayIndex(task.end) + 1),
          y1: center - 14,
          y2: center + 14
        };
      });
      const connectors = Array.from(document.querySelectorAll('.fkc-gantt__connector'));
      expect(connectors).toHaveLength(11);
      for (const connector of connectors) {
        const points = connector
          .getAttribute('data-fkc-points')!
          .split(' ')
          .map((pair) => {
            const [x, y] = pair.split(',').map(Number);
            return { x: x!, y: y! };
          });
        expect(points.length).toBeGreaterThan(1);
        for (let index = 1; index < points.length; index += 1) {
          for (const bar of bars) {
            expect(segmentHitsRect(points[index - 1]!, points[index]!, bar)).toBe(false);
          }
        }
      }
    } finally {
      proto.getBoundingClientRect = original;
    }
  });

  it('draws the today circle in the header and hides the plain tick under it', () => {
    render(<Gantt tasks={STORY_TASKS} scale="day" today="2026-11-18" />);
    const marker = document.querySelector('.fkc-gantt__today-marker')!;
    expect(marker.closest('.fkc-gantt__header')).not.toBeNull();
    expect(marker.textContent).toBe('18');
    const tick = document.querySelector('.fkc-gantt__tick[data-fkc-today]');
    expect(tick?.textContent).toBe('W');
    expect(document.querySelector('.fkc-gantt__today')).not.toBeNull();
  });

  it('keeps today at its exact day position on the week scale', () => {
    render(<Gantt tasks={STORY_TASKS} scale="week" today="2026-11-18" />);
    const marker = document.querySelector('.fkc-gantt__today-marker')!;
    expect(marker.textContent).toBe('18');
    expect(marker.getAttribute('style')).toContain('--fkc-gantt-start');
  });

  it('gives an outside label a surface halo class', () => {
    render(<Gantt tasks={STORY_TASKS} scale="week" />);
    const label = document.querySelector('.fkc-gantt__label--outside')!;
    expect(label.textContent).toBe('Research and interviews');
    expect(label.classList.contains('fkc-gantt__label--halo')).toBe(true);
  });

  it('dims the unrelated connectors while a bar with dependencies is hovered', () => {
    render(<Gantt tasks={STORY_TASKS} scale="week" />);
    const chartRow = document.querySelector('.fkc-gantt__row[data-fkc-row="spec"]') as HTMLElement;
    fireEvent.mouseOver(chartRow);
    expect(screen.getByRole('region').hasAttribute('data-fkc-connector-focus')).toBe(true);
    expect(document.querySelectorAll('.fkc-gantt__connector[data-fkc-active]')).toHaveLength(2);
  });
});
