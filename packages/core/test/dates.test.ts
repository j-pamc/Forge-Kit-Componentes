/**
 * Spec tests — date kit (spec/core/date-kit.md), data-driven from
 * spec/test-vectors/dates.json (ADR-0003 test vectors).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  parseISODate,
  formatISODate,
  isValidISODate,
  isLeapYear,
  daysInMonth,
  compareISODate,
  addDays,
  addMonths,
  addYears,
  startOfWeek,
  weekdayIndex,
  buildMonthGrid,
  isoWeekNumber,
  todayISO,
  formatISODateIntl
} from '../src';

const vectors = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../../../spec/test-vectors/dates.json', import.meta.url)),
    'utf8'
  )
) as {
  leapYears: { year: number; leap: boolean }[];
  daysInMonth: { year: number; month: number; days: number }[];
  parse: { input: string; valid: boolean; iso?: string }[];
  addDays: { from: string; amount: number; to: string }[];
  addMonths: { from: string; amount: number; to: string }[];
  monthGrid: {
    year: number;
    month: number;
    firstDayOfWeek: number;
    length: number;
    firstCell: string;
    lastCell: string;
    cells: string[];
  }[];
  isoWeek: { date: string; week: number }[];
};

describe('date kit — leap years (vector section)', () => {
  it.each(vectors.leapYears)('$year → leap=$leap', ({ year, leap }) => {
    expect(isLeapYear(year)).toBe(leap);
  });
});

describe('date kit — daysInMonth (vector section)', () => {
  it.each(vectors.daysInMonth)('$year-$month → $days days', ({ year, month, days }) => {
    expect(daysInMonth(year, month)).toBe(days);
  });

  it('throws RangeError outside 1..12 (no silent wrapping)', () => {
    expect(() => daysInMonth(2026, 0)).toThrow(RangeError);
    expect(() => daysInMonth(2026, 13)).toThrow(RangeError);
  });
});

describe('date kit — parse (vector section, strict, no self-correction)', () => {
  it.each(vectors.parse)('$input → valid=$valid', ({ input, valid }) => {
    expect(isValidISODate(input)).toBe(valid);
    const parsed = parseISODate(input);
    if (valid) {
      expect(parsed).not.toBeNull();
      expect(formatISODate(parsed!)).toBe(input);
    } else {
      expect(parsed).toBeNull();
    }
  });
});

describe('date kit — addDays (vector section)', () => {
  it.each(vectors.addDays)('$from + $amount → $to', ({ from, amount, to }) => {
    expect(addDays(from, amount)).toBe(to);
  });
});

describe('date kit — addMonths/addYears (vector section, clamping)', () => {
  it.each(vectors.addMonths)('$from + $amountm → $to', ({ from, amount, to }) => {
    expect(addMonths(from, amount)).toBe(to);
  });

  it('addYears clamps Feb 29 in a common year', () => {
    expect(addYears('2024-02-29', 1)).toBe('2025-02-28');
    expect(addYears('2026-06-15', 10)).toBe('2036-06-15');
  });
});

describe('date kit — monthGrid (vector section, APG 42-cell grid)', () => {
  it.each(vectors.monthGrid)(
    '$year-$month firstDay=$firstDayOfWeek → $length cells from $firstCell to $lastCell',
    ({ year, month, firstDayOfWeek, length, firstCell, lastCell, cells }) => {
      const grid = buildMonthGrid(year, month, firstDayOfWeek);
      expect(grid).toHaveLength(length);
      expect(grid[0]).toBe(firstCell);
      expect(grid[length - 1]).toBe(lastCell);
      expect(grid.slice(0, 7)).toEqual(cells);
      // strictly increasing by one day, all valid
      for (let i = 1; i < grid.length; i++) {
        const cell = grid[i]!;
        const previous = grid[i - 1]!;
        expect(isValidISODate(cell)).toBe(true);
        expect(addDays(previous, 1)).toBe(cell);
      }
      // the 1st of the month is inside the grid
      expect(grid).toContain(formatISODate({ year, month, day: 1 }));
      // starts on the requested weekday
      expect(weekdayIndex(grid[0]!, firstDayOfWeek)).toBe(0);
    }
  );
});

describe('date kit — isoWeekNumber (vector section, ISO-8601)', () => {
  it.each(vectors.isoWeek)('$date → week $week', ({ date, week }) => {
    expect(isoWeekNumber(date)).toBe(week);
  });
});

describe('date kit — compare / week helpers / today / Intl', () => {
  it('compareISODate orders chronologically and detects equality', () => {
    expect(compareISODate('2026-01-01', '2026-01-02')).toBe(-1);
    expect(compareISODate('2026-12-31', '2027-01-01')).toBe(-1);
    expect(compareISODate('2026-06-15', '2026-06-15')).toBe(0);
    expect(compareISODate('2024-02-29', '2024-02-28')).toBe(1);
  });

  it('startOfWeek walks back to the requested weekday', () => {
    expect(startOfWeek('2026-11-08', 1)).toBe('2026-11-02'); // Sunday → previous Monday
    expect(startOfWeek('2026-11-08', 0)).toBe('2026-11-08'); // already Sunday
    expect(startOfWeek('2026-11-02', 0)).toBe('2026-11-01');
  });

  it('weekdayIndex is relative to firstDayOfWeek', () => {
    expect(weekdayIndex('2026-11-08', 0)).toBe(0); // Sunday
    expect(weekdayIndex('2026-11-08', 1)).toBe(6);
    expect(weekdayIndex('2026-11-02', 1)).toBe(0); // Monday
  });

  it('todayISO is UTC-based and injectable (never host-local)', () => {
    expect(todayISO(new Date('2026-11-08T23:30:00-05:00'))).toBe('2026-11-09');
    expect(todayISO(new Date('2026-11-08T01:00:00+00:00'))).toBe('2026-11-08');
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('formatISODateIntl pins timeZone UTC (civil day never shifts)', () => {
    expect(formatISODateIntl('2026-11-08', { locale: 'en-US' })).toBe('11/8/2026');
    expect(formatISODateIntl('2026-11-08', { locale: 'pt-AO', dateStyle: 'long' })).toMatch(
      /8 de novembro de 2026/
    );
    // the same instant in any host timezone still formats the same civil day
    expect(formatISODateIntl('2026-01-01', { locale: 'en-GB' })).toBe('01/01/2026');
  });
});

describe('date kit — invariants (spec section 4)', () => {
  it('never returns a Date object (identity is the string)', () => {
    expect(parseISODate('2026-11-08')).toEqual({ year: 2026, month: 11, day: 8 });
    expect(addDays('2026-11-08', 1)).toBeTypeOf('string');
    expect(buildMonthGrid(2026, 11, 1)[0]).toBeTypeOf('string');
  });
});
