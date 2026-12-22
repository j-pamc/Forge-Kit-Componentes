/**
 * Shared pure helpers for the typeable date fields (DatePicker and
 * the range mode). Spec: spec/components/DatePicker.md.
 *
 * The segment order and separator come from Intl — the DOM follows the
 * locale's reading order (en → MDY, pt-AO → DMY, de → DD.MM.YYYY).
 */
import { isValidISODate, type ISODate } from '@forgekc/core';

export type Part = 'day' | 'month' | 'year';
export type Segments = Record<Part, string>;

export const MAX_LENGTH: Record<Part, number> = { day: 2, month: 2, year: 4 };
export const EMPTY_SEGMENTS: Segments = { day: '', month: '', year: '' };

/** True when the typed number is plausible for its slot (spec rule 2). */
export function inRange(part: Part, value: string): boolean {
  if (value.length === 0) return false;
  const number = Number(value);
  if (part === 'day') return number >= 1 && number <= 31;
  if (part === 'month') return number >= 1 && number <= 12;
  return value.length === 4; // year: any 4 digits, validated on commit
}

/** Segment order + separator from Intl.formatToParts (spec section 2). */
export function localeShape(locale: string): { order: Part[]; separator: string } {
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  }).formatToParts(new Date(Date.UTC(2001, 2, 3))); // 3/2/2001 → all values distinct
  const order: Part[] = [];
  let separator = '';
  for (const part of parts) {
    if (part.type === 'day') order.push('day');
    else if (part.type === 'month') order.push('month');
    else if (part.type === 'year') order.push('year');
    else if (part.type === 'literal' && separator === '' && part.value.trim() !== '') {
      separator = part.value;
    }
  }
  return {
    order: order.length === 3 ? order : (['day', 'month', 'year'] as Part[]),
    separator: separator || '/'
  };
}

export function segmentsFrom(value: ISODate | null | undefined): Segments {
  if (!value || !isValidISODate(value)) return EMPTY_SEGMENTS;
  const [year, month, day] = value.split('-');
  return { day: day!, month: month!, year: year! };
}

/** Strict assembly: complete + real calendar date, never self-corrected (ADR-0003). */
export function assemble(segments: Segments): ISODate | null {
  const { day, month, year } = segments;
  if (!day || !month || !year) return null;
  if (year.length !== 4) return null;
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isValidISODate(iso) ? iso : null;
}

export const isComplete = (segments: Segments): boolean =>
  segments.day.length > 0 && segments.month.length > 0 && segments.year.length > 0;

/**
 * Maps any Unicode decimal digit (Arabic-Indic, Devanagari, …) to ASCII 0-9.
 * `\p{Nd}` blocks are ten consecutive code points, so the offset inside the block is the digit.
 */
export function normalizeDigits(value: string): string {
  let out = '';
  for (const char of value) {
    if (!/\p{Nd}/u.test(char)) continue;
    let code = char.codePointAt(0)!;
    const end = code;
    while (code > 0 && /\p{Nd}/u.test(String.fromCodePoint(code - 1))) code -= 1;
    out += String(end - code);
  }
  return out;
}

/** Digits only (any script), capped to the slot length (spec rule 1). */
export function sanitize(part: Part, raw: string): string {
  return normalizeDigits(raw).slice(0, MAX_LENGTH[part]);
}

/** Regions whose week starts on Sunday when `Intl.Locale#weekInfo` is unavailable. */
const SUNDAY_REGIONS = new Set([
  'US',
  'CA',
  'BR',
  'MX',
  'JP',
  'PH',
  'KR',
  'TW',
  'HK',
  'IN',
  'IL',
  'ZA',
  'CO',
  'AR'
]);

/**
 * First weekday of the week for a locale (T1215): `0` = Sunday .. `6` = Saturday.
 *
 * Prefers `Intl.Locale#weekInfo` (ECMA-402); the small region table is the fallback for
 * runtimes that do not expose it yet. A language-only `en` tag keeps the library's
 * historical Monday default, while explicit `en-US`/`en-GB` honour their regions.
 */
export function firstDayOfWeekFor(locale: string): number {
  const tag = locale || 'en';
  try {
    const resolved = new Intl.Locale(tag);
    if (!resolved.region && tag.toLowerCase() === 'en') return 1;
    const weekInfo = (
      resolved as Intl.Locale & { weekInfo?: { firstDay?: number } }
    ).weekInfo;
    if (weekInfo?.firstDay) return weekInfo.firstDay % 7;
    const region = resolved.maximize().region;
    return region && SUNDAY_REGIONS.has(region) ? 0 : 1;
  } catch {
    const lower = tag.toLowerCase();
    if (lower === 'en-us' || lower === 'pt-br') return 0;
    return 1;
  }
}
