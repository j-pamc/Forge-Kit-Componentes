/**
 * Scheduling of Gantt tasks (spec/components/Gantt.md rules 8 and 9): a working-day calendar and the critical
 * path method over finish-to-start dependencies. Pure functions of ISO dates; no DOM and no local time zone.
 */
import { parseISODate } from '@forgekc/core';

export interface ScheduleCalendar {
  /** Weekdays that work, 0 (Sunday) to 6 (Saturday). Omitted or empty: every day works. */
  workingDays?: number[];
  /** ISO dates that never work. */
  holidays?: string[];
}

export interface ScheduleTask {
  id: string;
  name: string;
  start: string;
  end: string;
  dependsOn?: string[];
}

export interface TaskSchedule {
  id: string;
  /** Working days between the planned start and end, at least 1. */
  duration: number;
  earlyStart: string;
  earlyFinish: string;
  lateStart: string;
  lateFinish: string;
  /** Working days the task can slip without delaying the project. */
  slack: number;
  critical: boolean;
  /** The planned start is not after the planned end of a predecessor. */
  conflict: boolean;
}

export interface ScheduleResult {
  tasks: Map<string, TaskSchedule>;
  /** ISO date of the last early finish, or null with no task. */
  finish: string | null;
  /** The dependencies form a cycle, so no schedule is computed. */
  cycle: boolean;
}

const DAY_MS = 86_400_000;
const MAX_HORIZON_DAYS = 20_000;

export const dayNumber = (iso: string): number | null => {
  const parsed = parseISODate(iso);
  return parsed ? Date.UTC(parsed.year, parsed.month - 1, parsed.day) / DAY_MS : null;
};

export const isoOf = (day: number): string => new Date(day * DAY_MS).toISOString().slice(0, 10);

const holidaySet = (calendar?: ScheduleCalendar) => {
  const days = new Set<number>();
  for (const date of calendar?.holidays ?? []) {
    const day = dayNumber(date);
    if (day !== null) days.add(day);
  }
  return days;
};

const weekdaySet = (calendar?: ScheduleCalendar): Set<number> | null => {
  const days = (calendar?.workingDays ?? []).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  return days.length > 0 ? new Set(days) : null;
};

const worksOn = (day: number, weekdays: Set<number> | null, holidays: Set<number>): boolean => {
  if (holidays.has(day)) return false;
  if (!weekdays) return true;
  // 1970-01-01 (day 0) was a Thursday (4)
  return weekdays.has((((day + 4) % 7) + 7) % 7);
};

export function isWorkingDay(iso: string, calendar?: ScheduleCalendar): boolean {
  const day = dayNumber(iso);
  return day !== null && worksOn(day, weekdaySet(calendar), holidaySet(calendar));
}

/** Working days in the inclusive range; 0 when the range is reversed or invalid. */
export function workingDaysBetween(startIso: string, endIso: string, calendar?: ScheduleCalendar): number {
  const start = dayNumber(startIso);
  const end = dayNumber(endIso);
  if (start === null || end === null || end < start) return 0;
  const weekdays = weekdaySet(calendar);
  const holidays = holidaySet(calendar);
  let count = 0;
  for (let day = start; day <= end && day - start < MAX_HORIZON_DAYS; day += 1) {
    if (worksOn(day, weekdays, holidays)) count += 1;
  }
  return count;
}

/**
 * Moves `amount` working days from a date: forwards from the first working day on or after it, backwards from
 * the last working day on or before it. Zero rolls a non-working date forward.
 */
export function addWorkingDays(iso: string, amount: number, calendar?: ScheduleCalendar): string {
  const start = dayNumber(iso);
  if (start === null) return iso;
  const weekdays = weekdaySet(calendar);
  const holidays = holidaySet(calendar);
  const step = amount < 0 ? -1 : 1;
  let day = start;
  for (let guard = 0; !worksOn(day, weekdays, holidays) && guard < MAX_HORIZON_DAYS; guard += 1) day += step;
  let remaining = Math.abs(Math.trunc(amount));
  for (let guard = 0; remaining > 0 && guard < MAX_HORIZON_DAYS; guard += 1) {
    day += step;
    if (worksOn(day, weekdays, holidays)) remaining -= 1;
  }
  return isoOf(day);
}

/**
 * Critical path method over finish-to-start dependencies, in working days. The forward pass starts each task at
 * the later of its planned start and the day after its predecessors finish; the backward pass runs from the
 * project finish. A task with zero slack is critical.
 */
export function computeSchedule(tasks: ScheduleTask[], calendar?: ScheduleCalendar): ScheduleResult {
  const valid = tasks.filter((task) => {
    const start = dayNumber(task.start);
    const end = dayNumber(task.end);
    return start !== null && end !== null && end >= start;
  });
  if (valid.length === 0) return { tasks: new Map(), finish: null, cycle: false };

  const byId = new Map(valid.map((task) => [task.id, task]));
  const preds = new Map(valid.map((task) => [task.id, (task.dependsOn ?? []).filter((id) => byId.has(id) && id !== task.id)]));
  const succs = new Map<string, string[]>(valid.map((task) => [task.id, []]));
  for (const [id, list] of preds) for (const pred of list) succs.get(pred)!.push(id);

  // Topological order (Kahn); leftovers mean a cycle.
  const indegree = new Map([...preds].map(([id, list]) => [id, list.length]));
  const order: string[] = [];
  const queue = [...indegree].filter(([, count]) => count === 0).map(([id]) => id);
  while (queue.length > 0) {
    const id = queue.shift()!;
    order.push(id);
    for (const next of succs.get(id)!) {
      indegree.set(next, indegree.get(next)! - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  if (order.length !== valid.length) return { tasks: new Map(), finish: null, cycle: true };

  // Working-day ordinals from the earliest planned start; the horizon leaves room for pushed tasks.
  const weekdays = weekdaySet(calendar);
  const holidays = holidaySet(calendar);
  const base = Math.min(...valid.map((task) => dayNumber(task.start)!));
  const lastPlanned = Math.max(...valid.map((task) => dayNumber(task.end)!));
  const totalDuration = valid.reduce((sum, task) => sum + (dayNumber(task.end)! - dayNumber(task.start)! + 1), 0);
  const horizon = Math.min(MAX_HORIZON_DAYS, lastPlanned - base + 1 + totalDuration * 7 + 14);
  const days: number[] = [];
  for (let offset = 0; offset < horizon; offset += 1) {
    if (worksOn(base + offset, weekdays, holidays)) days.push(base + offset);
  }
  if (days.length === 0) return { tasks: new Map(), finish: null, cycle: false };

  const ordinalOnOrAfter = (day: number): number => {
    let low = 0;
    let high = days.length - 1;
    let found = days.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (days[mid]! >= day) {
        found = mid;
        high = mid - 1;
      } else low = mid + 1;
    }
    return found;
  };

  const duration = new Map<string, number>();
  for (const task of valid) {
    duration.set(task.id, Math.max(1, workingDaysBetween(task.start, task.end, calendar)));
  }

  const early = new Map<string, { start: number; finish: number }>();
  const conflict = new Map<string, boolean>();
  for (const id of order) {
    const task = byId.get(id)!;
    const planned = ordinalOnOrAfter(dayNumber(task.start)!);
    let start = planned;
    let clash = false;
    for (const pred of preds.get(id)!) {
      start = Math.max(start, early.get(pred)!.finish + 1);
      if (dayNumber(task.start)! <= dayNumber(byId.get(pred)!.end)!) clash = true;
    }
    early.set(id, { start, finish: start + duration.get(id)! - 1 });
    conflict.set(id, clash);
  }

  const projectFinish = Math.max(...[...early.values()].map((value) => value.finish));
  const late = new Map<string, { start: number; finish: number }>();
  for (const id of [...order].reverse()) {
    const next = succs.get(id)!;
    const finish = next.length === 0 ? projectFinish : Math.min(...next.map((s) => late.get(s)!.start - 1));
    late.set(id, { start: finish - duration.get(id)! + 1, finish });
  }

  const dateOf = (ordinal: number) => isoOf(days[Math.min(Math.max(ordinal, 0), days.length - 1)]!);
  const result = new Map<string, TaskSchedule>();
  for (const task of valid) {
    const e = early.get(task.id)!;
    const l = late.get(task.id)!;
    const slack = l.start - e.start;
    result.set(task.id, {
      id: task.id,
      duration: duration.get(task.id)!,
      earlyStart: dateOf(e.start),
      earlyFinish: dateOf(e.finish),
      lateStart: dateOf(l.start),
      lateFinish: dateOf(l.finish),
      slack,
      critical: slack === 0,
      conflict: conflict.get(task.id)!
    });
  }
  return { tasks: result, finish: dateOf(projectFinish), cycle: false };
}
