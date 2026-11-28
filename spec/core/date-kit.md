# Spec: Date kit (Gregorian civil dates)

- Layer: L3 `@forgekc/core` · Tier: primitive (no DOM)
- Spec source: ADR-0003 (accepted 2026-11-08); ECMA-402 for the `Intl` formatter; APG Date Picker Dialog for the grid shape (consumed by Calendar in a later slice)
- Status: approved for implementation (2026-11-08)
- Vectors: `spec/test-vectors/dates.json` (generated from V8 `Date` in UTC as an independent reference; consumed here in Vitest and later in xUnit — T8)

## 1. Purpose

Pure, framework-free Gregorian calendar math for civil dates. **No date library** (ADR-0003, decision 1). Everything is a string or number — never a `Date` used as identity, never a local timestamp at 00:00 (decision 2 and implementation rule 4).

## 2. Types

```ts
type ISODate = string;          // "YYYY-MM-DD", validated on entry
interface CivilDate { year: number; month: number; day: number } // month 1..12
```

## 3. API (behaviour, testable rules)

1. **`parseISODate(value: string): CivilDate | null`** — strict: exactly `YYYY-MM-DD` (4-2-2 digits, hyphens), real calendar date. Invalid input returns `null`; **never silently self-corrects** (ADR-0003 rule: visible error).
2. **`formatISODate(date: CivilDate): ISODate`** — zero-padded inverse of (1).
3. **`isValidISODate(value: string): boolean`** — `parseISODate(value) !== null`.
4. **`isLeapYear(year: number): boolean`** — divisible by 4, except centuries not divisible by 400 (1900 no, 2000 yes, 2100 no, 2400 yes).
5. **`daysInMonth(year: number, month: number): number`** — 28/29/30/31; `month` in 1..12 (out of range throws `RangeError`).
6. **`compareISODate(a: ISODate, b: ISODate): -1 | 0 | 1`** — lexicographic on the validated ISO string equals chronological order.
7. **`addDays(iso: ISODate, amount: number): ISODate`** — day arithmetic across month/year/leap boundaries (DST is irrelevant: civil dates, no clock).
8. **`addMonths(iso: ISODate, amount: number): ISODate`** — month arithmetic with **clamping** of the day to the last day of the target month (`2024-01-31 +1m → 2024-02-29`; `2024-02-29 +12m → 2025-02-28`).
9. **`addYears(iso: ISODate, amount: number): ISODate`** — same clamping (Feb 29 → Feb 28 in a common year).
10. **`startOfWeek(iso: ISODate, firstDayOfWeek: number): ISODate`** — `firstDayOfWeek` 0=Sunday..6=Saturday (from `regional`, per-instance override — ADR-0003 rule 4).
11. **`weekdayIndex(iso: ISODate, firstDayOfWeek: number): number`** — 0..6 position within that week.
12. **`buildMonthGrid(year: number, month: number, firstDayOfWeek: number): ISODate[]`** — **always 42 cells** (6 weeks), starting at the first day of the week containing the 1st of the month and ending 41 days later (APG grid shape; stable size avoids layout jumps).
13. **`isoWeekNumber(iso: ISODate): number`** — ISO-8601 week date: week starts Monday, week 1 contains the first Thursday of the year (`showWeekNumbers` in A9). Independent of `firstDayOfWeek`.
14. **`todayISO(now?: Date): ISODate`** — `YYYY-MM-DD` **in UTC** by default (injectable `now` for tests); the app's day identity must not depend on the host timezone.
15. **`formatISODateIntl(iso: ISODate, options: { locale?: string; …Intl.DateTimeFormatOptions }): string`** — formatting via `Intl` (ADR-0003 rule 3). **Always pins `timeZone: 'UTC'`** so the civil day never shifts (classic timezone bug).

## 4. Invariants (asserted by tests)

- Round trip: `formatISODate(parseISODate(x)) === x` for every valid `x`.
- All outputs of `addDays`/`addMonths`/`addYears`/`buildMonthGrid` are valid ISO dates.
- Grid cells are strictly increasing by one day.
- No `Date` object is returned by any function (identity is the string).

## 5. Test vectors

`spec/test-vectors/dates.json` sections: `leapYears`, `daysInMonth`, `parse`, `addDays`, `addMonths`, `monthGrid` (first/last cell + first week), `isoWeek`. The test file iterates every section (data-driven), so adding a vector needs no code change.

## 6. Out of scope (v1)

Non-Gregorian calendars (the `CalendarRules` contract leaves the door open — ADR-0003 rule 5), timezones as identity, recurrence, locales in the kit itself (formatting is `Intl`, consumed by components).

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; algorithms implemented from the Gregorian calendar rules and ECMA-402/ISO 8601 specifications",
  "referencesConsulted": [
    "https://www.ecma-international.org/ecma-402/",
    "https://en.wikipedia.org/wiki/ISO_week_date"
  ],
  "assistedBy": null
}
```
