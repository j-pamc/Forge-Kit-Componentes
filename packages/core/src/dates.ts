/**
 * Gregorian civil-date kit — pure functions, no date library (ADR-0003).
 * Spec: spec/core/date-kit.md · Vectors: spec/test-vectors/dates.json
 *
 * Identity is always the ISO 8601 day string ("YYYY-MM-DD"), never a
 * timestamp and never a local `Date` (ADR-0003 implementation rule 4).
 */

export type ISODate = string;

export interface CivilDate {
  /** 1..9999 */
  year: number;
  /** 1..12 */
  month: number;
  /** 1..daysInMonth(year, month) */
  day: number;
}

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
const MS_PER_DAY = 86_400_000;

const pad2 = (value: number) => String(value).padStart(2, '0');

/** Civil day as a UTC instant — avoids the Date.UTC(year < 100) → 1900s trap. */
function utcDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

/** Parses a validated ISO string into a UTC Date (throws on invalid input). */
function mustParse(iso: ISODate): Date {
  const parsed = parseISODate(iso);
  if (!parsed) {
    throw new RangeError(`[ForgeKC] invalid ISO date: "${String(iso)}".`);
  }
  return utcDate(parsed.year, parsed.month, parsed.day);
}

function assertIntegerInRange(value: number, min: number, max: number, name: string): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`[ForgeKC] ${name} must be an integer in ${min}..${max}, got ${value}.`);
  }
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  assertIntegerInRange(year, 1, 9999, 'year');
  assertIntegerInRange(month, 1, 12, 'month');
  return month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1] ?? 31;
}

/** Strict parse: exactly YYYY-MM-DD and a real calendar date — never self-corrects. */
export function parseISODate(value: string): CivilDate | null {
  const match = ISO_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function formatISODate(date: CivilDate): ISODate {
  const { year, month, day } = date;
  assertIntegerInRange(year, 1, 9999, 'year');
  assertIntegerInRange(month, 1, 12, 'month');
  assertIntegerInRange(day, 1, daysInMonth(year, month), 'day');
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function isValidISODate(value: string): boolean {
  return parseISODate(value) !== null;
}

/** Chronological order (lexicographic on validated ISO strings). */
export function compareISODate(a: ISODate, b: ISODate): -1 | 0 | 1 {
  const left = mustParse(a);
  const right = mustParse(b);
  const lt = left.getTime();
  const rt = right.getTime();
  return lt < rt ? -1 : lt > rt ? 1 : 0;
}

export function addDays(iso: ISODate, amount: number): ISODate {
  const date = mustParse(iso);
  date.setUTCDate(date.getUTCDate() + amount);
  return formatISODate({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate()
  });
}

/** Month arithmetic with clamping: 2024-01-31 +1m → 2024-02-29 (spec rule 8). */
export function addMonths(iso: ISODate, amount: number): ISODate {
  assertIntegerInRange(amount, -120_000, 120_000, 'amount');
  const date = mustParse(iso);
  const targetMonthIndex = date.getUTCFullYear() * 12 + date.getUTCMonth() + amount;
  const targetYear = Math.floor(targetMonthIndex / 12);
  const targetMonth = (targetMonthIndex % 12 + 12) % 12 + 1;
  const targetDay = Math.min(date.getUTCDate(), daysInMonth(targetYear, targetMonth));
  return formatISODate({ year: targetYear, month: targetMonth, day: targetDay });
}

/** Year arithmetic (Feb 29 → Feb 28 in a common year, spec rule 9). */
export function addYears(iso: ISODate, amount: number): ISODate {
  return addMonths(iso, amount * 12);
}

function assertFirstDayOfWeek(firstDayOfWeek: number): void {
  assertIntegerInRange(firstDayOfWeek, 0, 6, 'firstDayOfWeek');
}

export function weekdayIndex(iso: ISODate, firstDayOfWeek: number): number {
  assertFirstDayOfWeek(firstDayOfWeek);
  const date = mustParse(iso);
  return (date.getUTCDay() - firstDayOfWeek + 7) % 7;
}

export function startOfWeek(iso: ISODate, firstDayOfWeek: number): ISODate {
  return addDays(iso, -weekdayIndex(iso, firstDayOfWeek));
}

/** APG month grid: always 42 cells (6 weeks), from the week containing the 1st. */
export function buildMonthGrid(
  year: number,
  month: number,
  firstDayOfWeek: number
): ISODate[] {
  assertIntegerInRange(year, 1, 9999, 'year');
  assertIntegerInRange(month, 1, 12, 'month');
  assertFirstDayOfWeek(firstDayOfWeek);
  const firstOfMonth = utcDate(year, month, 1);
  const offset = (firstOfMonth.getUTCDay() - firstDayOfWeek + 7) % 7;
  const start = formatISODate({
    year: firstOfMonth.getUTCFullYear(),
    month: firstOfMonth.getUTCMonth() + 1,
    day: firstOfMonth.getUTCDate()
  });
  const firstCell = offset === 0 ? start : addDays(start, -offset);
  const grid: ISODate[] = [];
  for (let i = 0; i < 42; i++) {
    grid.push(i === 0 ? firstCell : addDays(firstCell, i));
  }
  return grid;
}

/** ISO-8601 week number (week 1 contains the first Thursday of the year). */
export function isoWeekNumber(iso: ISODate): number {
  const date = mustParse(iso);
  const dayNr = (date.getUTCDay() + 6) % 7; // Monday = 0
  date.setUTCDate(date.getUTCDate() - dayNr + 3); // nearest Thursday
  const year = date.getUTCFullYear();
  const firstThursday = utcDate(year, 1, 4);
  const firstThursdayNr = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstThursdayNr + 3);
  return 1 + Math.round((date.getTime() - firstThursday.getTime()) / (7 * MS_PER_DAY));
}

/** Day identity in UTC (injectable clock) — never the host timezone's day. */
export function todayISO(now: Date = new Date()): ISODate {
  return formatISODate({
    year: now.getUTCFullYear(),
    month: now.getUTCMonth() + 1,
    day: now.getUTCDate()
  });
}

/** Creating a formatter costs far more than using one, and a calendar formats hundreds of days per render. */
const formatters = new Map<string, Intl.DateTimeFormat>();
const MAX_FORMATTERS = 100;

function formatterFor(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify([locale, options]);
  let formatter = formatters.get(key);
  if (!formatter) {
    if (formatters.size >= MAX_FORMATTERS) formatters.clear();
    formatter = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options });
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * Formatting via Intl (ADR-0003 rule 3) with `timeZone: 'UTC'` pinned so the
 * civil day never shifts with the host timezone (spec rule 15).
 */
export function formatISODateIntl(
  iso: ISODate,
  options: Intl.DateTimeFormatOptions & { locale?: string } = {}
): string {
  const { locale, ...formatterOptions } = options;
  const date = mustParse(iso);
  return formatterFor(locale, formatterOptions).format(date);
}
