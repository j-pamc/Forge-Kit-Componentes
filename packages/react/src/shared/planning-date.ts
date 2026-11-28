/**
 * Date math shared by the planning entries. The primitives come from @forgekc/core
 * (external to the bundle); this module only holds the rules the two planners agree on.
 */
import { compareISODate, formatISODate, isValidISODate, parseISODate } from '@forgekc/core';

/** Inclusive ISO date of today, with no dependency on the host clock in tests. */
export function todayISO(now: Date = new Date()): string {
  return formatISODate({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate()
  });
}

/** A due date is overdue only after its calendar day has passed. */
export function isOverdueISO(date: string, today: string): boolean {
  return isValidISODate(date) && compareISODate(date, today) < 0;
}

/** First day of the ISO quarter that contains a valid date. */
export function startOfQuarter(value: string): string {
  const parsed = parseISODate(value)!;
  return formatISODate({
    year: parsed.year,
    month: Math.floor((parsed.month - 1) / 3) * 3 + 1,
    day: 1
  });
}
