/**
 * Spec tests — Gantt scheduling (spec/components/Gantt.md rules 8 and 9): working-day calendar and critical path.
 */
import { describe, it, expect } from 'vitest';
import {
  addWorkingDays,
  computeSchedule,
  isWorkingDay,
  workingDaysBetween
} from '../src/Gantt/schedule';

// 2026-11-16 is a Monday
const week = { workingDays: [1, 2, 3, 4, 5] };

describe('calendar', () => {
  it('Monday to Friday are working days by default and weekends are not', () => {
    expect(isWorkingDay('2026-11-16', week)).toBe(true);
    expect(isWorkingDay('2026-11-20', week)).toBe(true);
    expect(isWorkingDay('2026-11-21', week)).toBe(false);
    expect(isWorkingDay('2026-11-22', week)).toBe(false);
  });

  it('without a calendar every day works', () => {
    expect(isWorkingDay('2026-11-21')).toBe(true);
    expect(isWorkingDay('2026-11-22', {})).toBe(true);
  });

  it('holidays are not working days', () => {
    expect(isWorkingDay('2026-11-17', { ...week, holidays: ['2026-11-17'] })).toBe(false);
  });

  it('counts the working days of an inclusive range', () => {
    expect(workingDaysBetween('2026-11-16', '2026-11-22', week)).toBe(5);
    expect(workingDaysBetween('2026-11-16', '2026-11-22', { ...week, holidays: ['2026-11-18'] })).toBe(4);
    expect(workingDaysBetween('2026-11-16', '2026-11-22')).toBe(7);
    expect(workingDaysBetween('2026-11-22', '2026-11-16', week)).toBe(0);
  });

  it('adds working days forwards and backwards, landing on a working day', () => {
    expect(addWorkingDays('2026-11-20', 1, week)).toBe('2026-11-23'); // Friday + 1 = Monday
    expect(addWorkingDays('2026-11-23', -1, week)).toBe('2026-11-20');
    expect(addWorkingDays('2026-11-21', 0, week)).toBe('2026-11-23'); // a Saturday rolls forward
    expect(addWorkingDays('2026-11-16', 5, week)).toBe('2026-11-23');
  });

  it('a calendar with no working weekday falls back to every day', () => {
    expect(isWorkingDay('2026-11-21', { workingDays: [] })).toBe(true);
  });
});

describe('critical path', () => {
  const tasks = [
    { id: 'a', name: 'Design', start: '2026-11-16', end: '2026-11-18' }, // 3 days
    { id: 'b', name: 'Build', start: '2026-11-19', end: '2026-11-24', dependsOn: ['a'] }, // Thu Fri Mon Tue = 4 working days
    { id: 'c', name: 'Docs', start: '2026-11-19', end: '2026-11-19', dependsOn: ['a'] }, // 1 day, lots of slack
    { id: 'd', name: 'Release', start: '2026-11-25', end: '2026-11-25', dependsOn: ['b', 'c'] }
  ];

  it('marks the longest chain critical and reports slack in working days', () => {
    const result = computeSchedule(tasks, week);
    expect(result.cycle).toBe(false);
    const get = (id: string) => result.tasks.get(id)!;
    expect(get('a').critical).toBe(true);
    expect(get('b').critical).toBe(true);
    expect(get('d').critical).toBe(true);
    expect(get('c').critical).toBe(false);
    expect(get('c').slack).toBe(3);
    expect(get('b').slack).toBe(0);
    expect(get('b').duration).toBe(4);
  });

  it('gives the early and late dates of each task and the project finish', () => {
    const result = computeSchedule(tasks, week);
    expect(result.finish).toBe('2026-11-25');
    expect(result.tasks.get('b')).toMatchObject({ earlyStart: '2026-11-19', earlyFinish: '2026-11-24' });
    expect(result.tasks.get('c')).toMatchObject({ earlyStart: '2026-11-19', earlyFinish: '2026-11-19', lateFinish: '2026-11-24' });
  });

  it('pushes a task that starts before its predecessor ends and flags the conflict', () => {
    const result = computeSchedule(
      [
        { id: 'a', name: 'A', start: '2026-11-16', end: '2026-11-20' },
        { id: 'b', name: 'B', start: '2026-11-18', end: '2026-11-19', dependsOn: ['a'] }
      ],
      week
    );
    expect(result.tasks.get('b')!.conflict).toBe(true);
    expect(result.tasks.get('b')!.earlyStart).toBe('2026-11-23');
    expect(result.tasks.get('a')!.conflict).toBe(false);
  });

  it('a task never starts before its own planned start', () => {
    const result = computeSchedule(
      [
        { id: 'a', name: 'A', start: '2026-11-16', end: '2026-11-16' },
        { id: 'b', name: 'B', start: '2026-11-25', end: '2026-11-25', dependsOn: ['a'] }
      ],
      week
    );
    expect(result.tasks.get('b')!.earlyStart).toBe('2026-11-25');
    expect(result.tasks.get('b')!.conflict).toBe(false);
  });

  it('independent tasks: the longest one is critical, the others have slack', () => {
    const result = computeSchedule(
      [
        { id: 'a', name: 'A', start: '2026-11-16', end: '2026-11-20' },
        { id: 'b', name: 'B', start: '2026-11-16', end: '2026-11-17' }
      ],
      week
    );
    expect(result.tasks.get('a')!.critical).toBe(true);
    expect(result.tasks.get('b')!.critical).toBe(false);
    expect(result.tasks.get('b')!.slack).toBe(3);
  });

  it('detects a dependency cycle and reports no critical path', () => {
    const result = computeSchedule(
      [
        { id: 'a', name: 'A', start: '2026-11-16', end: '2026-11-17', dependsOn: ['b'] },
        { id: 'b', name: 'B', start: '2026-11-18', end: '2026-11-19', dependsOn: ['a'] }
      ],
      week
    );
    expect(result.cycle).toBe(true);
    expect([...result.tasks.values()].some((task) => task.critical)).toBe(false);
  });

  it('ignores unknown predecessors, invalid dates and an empty list', () => {
    expect(computeSchedule([], week)).toEqual({ tasks: new Map(), finish: null, cycle: false });
    const result = computeSchedule(
      [
        { id: 'a', name: 'A', start: '2026-11-16', end: '2026-11-17', dependsOn: ['ghost'] },
        { id: 'b', name: 'B', start: 'nope', end: '2026-11-17' }
      ],
      week
    );
    expect(result.tasks.has('a')).toBe(true);
    expect(result.tasks.has('b')).toBe(false);
  });

  it('holidays lengthen the schedule', () => {
    const plain = computeSchedule(tasks, week);
    const holiday = computeSchedule(tasks, { ...week, holidays: ['2026-11-23'] });
    expect(holiday.tasks.get('b')!.duration).toBe(plain.tasks.get('b')!.duration - 1);
  });
});
