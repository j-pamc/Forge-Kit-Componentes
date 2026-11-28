import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { Gantt, type GanttTask } from '../src/entries/planning';

afterEach(cleanup);

const css = () =>
  readFileSync(path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'gantt.css'), 'utf8');

const LONG: GanttTask[] = [
  {
    id: 'a',
    name: 'Prepare the detailed requirements for the regional migration programme across every market',
    start: '2026-11-02',
    end: '2026-11-06',
    progress: 30,
    assignee: 'Ada Lovelace'
  },
  { id: 'b', name: 'Build', start: '2026-11-09', end: '2026-11-20', dependsOn: ['a'], assignee: 'Grace Hopper' }
];

describe('Gantt — table columns', () => {
  it('header cells carry a declared minimum width for every column', () => {
    render(<Gantt showTable tasks={LONG} columns={['name', 'start', 'end', 'assignee', 'progress', 'slack']} />);
    const headers = [...document.querySelectorAll('.fkc-gantt__head th')].map((th) =>
      th.getAttribute('data-fkc-column')
    );
    expect(headers).toEqual(['name', 'dates', 'assignee', 'progress', 'slack', 'after']);
    const sheet = css();
    expect(sheet).toMatch(/--_col-name:\s*calc\(var\(--fkc-size-192\) \+ var\(--fkc-size-32\)\)/);
    expect(sheet).toMatch(/--_col-dates:\s*calc\(var\(--fkc-size-80\) \+ var\(--fkc-size-64\)\)/);
    expect(sheet).toMatch(/--_col-assignee:\s*calc\(var\(--fkc-size-64\) \* 2\)/);
    expect(sheet).toMatch(/--_col-progress:\s*calc\(var\(--fkc-size-80\) \+ var\(--fkc-size-16\)\)/);
    expect(sheet).toMatch(/--_col-short:\s*var\(--fkc-size-80\)/);
    for (const column of ['name', 'dates', 'assignee', 'progress']) {
      expect(sheet).toMatch(
        new RegExp(String.raw`\[data-fkc-column="${column}"\]\s*\{[^}]*min-inline-size:\s*var\(--_col-`)
      );
    }
    expect(sheet).toMatch(
      /data-fkc-column="slack"\],\s*\.fkc-gantt__cell\[data-fkc-column="after"\]\s*\{[^}]*min-inline-size:\s*var\(--_col-short\)/
    );
  });

  it('the table pane is wide enough for Name and Dates and scrolls inside itself', () => {
    const sheet = css();
    expect(sheet).toMatch(
      /\.fkc-gantt__split \.fkc-resizable__start\s*\{[^}]*max\(var\(--fkc-resizable-size/
    );
    expect(sheet).toMatch(/\.fkc-gantt__tablewrap\s*\{[^}]*overflow:\s*auto/);
    expect(sheet).toMatch(/\.fkc-gantt__table\s*\{[^}]*table-layout:\s*fixed/);
  });

  it('long task names are clamped to two lines and keep their full text in the cell title', () => {
    render(<Gantt showTable tasks={LONG} />);
    const name = document.querySelector('[data-fkc-task="a"] [data-fkc-column="name"]') as HTMLElement;
    expect(name.getAttribute('title')).toBe(LONG[0]!.name);
    expect(name.querySelector('.fkc-gantt__name')?.textContent).toContain(LONG[0]!.name);
    const sheet = css();
    expect(sheet).toMatch(/\.fkc-gantt__name\s*\{[^}]*-webkit-line-clamp:\s*2/);
    expect(sheet).toMatch(/\.fkc-gantt__name\s*\{[^}]*white-space:\s*normal/);
  });

  it('the assignee cell shows initials and the name in one row', () => {
    render(<Gantt showTable tasks={LONG} />);
    const cell = document.querySelector('[data-fkc-task="a"] [data-fkc-column="assignee"]') as HTMLElement;
    expect(cell.querySelector('.fkc-gantt__avatar')?.textContent).toBe('AL');
    expect(cell.textContent).toContain('Ada Lovelace');
  });

  it('table rows and timeline rows share the same height token', () => {
    const sheet = css();
    expect(sheet).toMatch(/\.fkc-gantt__task,\s*\.fkc-gantt__task \.fkc-gantt__cell\s*\{[^}]*block-size:\s*var\(--fkc-gantt-row-h,\s*var\(--_row-h\)\)/);
    expect(sheet).toMatch(/\.fkc-gantt__row\s*\{[^}]*block-size:\s*var\(--fkc-gantt-row-h,\s*var\(--_row-h\)\)/);
  });
});
