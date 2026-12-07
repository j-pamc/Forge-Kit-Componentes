'use client';

/**
 * Internal calendar grid shared by both DatePicker modes. It keeps the APG grid, toolbar and
 * keyboard map in one place (T1020); the public entry is `<DatePicker inline />`.
 */

import { isRtl } from './dir';
import { useEffect, useId, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { Select } from './Select';
import { NumberInput } from './NumberInput';
import {
  addDays,
  addMonths,
  buildMonthGrid,
  compareISODate,
  formatISODate,
  formatISODateIntl,
  isoWeekNumber,
  parseISODate,
  startOfWeek,
  todayISO,
  weekdayIndex,
  type ISODate,
  messagesFor
} from '@forgekc/core';
import { firstDayOfWeekFor } from './date-field';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';

export interface CalendarGridProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Selected day (civil ISO date, ADR-0003), or the range start in range mode. */
  value?: ISODate | null;
  /** Range end; when set the grid renders a range selection. */
  rangeEnd?: ISODate | null;
  /** Marks the grid as the range variant (range data attributes and hover preview). */
  range?: boolean;
  /** Preview start (usually the range start or the hovered day while picking). */
  previewStart?: ISODate | null;
  /** Preview end (usually the hovered day while picking). */
  previewEnd?: ISODate | null;
  /** Called with the selected ISO date. */
  onChange?: (date: ISODate) => void;
  /** Called as the pointer enters a day and with null when it leaves the grid. */
  onDayHover?: (date: ISODate | null) => void;
  /** Today, injectable for tests (defaults to todayISO()). */
  today?: ISODate;
  /** Initial visible month (defaults to value → today). */
  defaultMonth?: ISODate;
  /** Earliest selectable date. */
  min?: ISODate;
  /** Latest selectable date. */
  max?: ISODate;
  /** Dates that cannot be selected. */
  disabledDates?: ISODate[];
  /** Weekday numbers blocked, 0 = Sunday .. 6 = Saturday. */
  disabledDays?: number[];
  /** 0 = Sunday .. 6 = Saturday (defaults from the locale, T1215). */
  firstDayOfWeek?: number;
  /** Shows the ISO week number column. */
  showWeekNumbers?: boolean;
  /** BCP-47 tag for the Intl labels (defaults to provider regional.locale → en). */
  locale?: string;
  /** Accessible name for the grid (otherwise it is labelled by the month heading). */
  label?: string;
  /** Months rendered together (default 1); they wrap and stack when the container is narrow. */
  numberOfMonths?: number;
  /** Per-instance shortcut overrides keyed by action (`today`); `false` disables an action. */
  shortcuts?: ComponentShortcutsProp;
  texts?: {
    today?: string;
    prevMonth?: string;
    nextMonth?: string;
    month?: string;
    year?: string;
  };
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('datepicker');

function monthStart(iso: ISODate): ISODate {
  const parsed = parseISODate(iso);
  if (!parsed) return iso;
  return formatISODate({ year: parsed.year, month: parsed.month, day: 1 });
}

/** True when `day` lies inside the inclusive span of two dates (independent of order). */
function insideSpan(day: ISODate, a: ISODate | null | undefined, b: ISODate | null | undefined): boolean {
  if (!a || !b) return false;
  const lower = compareISODate(a, b) <= 0 ? a : b;
  const upper = compareISODate(a, b) <= 0 ? b : a;
  return compareISODate(day, lower) >= 0 && compareISODate(day, upper) <= 0;
}

const yearOf = (iso: ISODate | undefined): number | undefined =>
  iso ? parseISODate(iso)?.year : undefined;

export function CalendarGrid({
  value = null,
  rangeEnd = null,
  range = false,
  previewStart = null,
  previewEnd = null,
  onChange,
  onDayHover,
  today,
  defaultMonth,
  min,
  max,
  disabledDates = [],
  disabledDays = [],
  firstDayOfWeek,
  showWeekNumbers = false,
  locale,
  label,
  numberOfMonths = 1,
  shortcuts,
  texts,
  className,
  ...rest
}: CalendarGridProps) {
  const { config, texts: ctxTexts } = useForgeKC();
  const headingId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<ISODate | null>(null);
  useComponentShortcuts(
    'Calendar',
    {
      today: {
        keys: 'Mod+Shift+C',
        handler: () => {
          const button = rootRef.current?.querySelector<HTMLButtonElement>('.fkc-calendar__today');
          if (button && !button.disabled) button.click();
        }
      }
    },
    shortcuts
  );
  const previousValue = useRef<ISODate | null>(value);

  const regional = config?.['regional'] as { locale?: string } | undefined;
  const localeTag = locale ?? regional?.locale ?? 'en';
  const todayIso = today ?? todayISO();
  const effectiveFirstDay = firstDayOfWeek ?? firstDayOfWeekFor(localeTag);

  const [viewMonth, setViewMonth] = useState<ISODate>(() => monthStart(defaultMonth ?? value ?? todayIso));
  const [active, setActive] = useState<ISODate>(() => value ?? todayIso);

  const disabledSet = useMemo(() => new Set(disabledDates), [disabledDates]);

  const isDisabled = (iso: ISODate): boolean => {
    if (min && compareISODate(iso, min) < 0) return true;
    if (max && compareISODate(iso, max) > 0) return true;
    if (disabledSet.has(iso)) return true;
    return disabledDays.length > 0 && disabledDays.includes(weekdayIndex(iso, 0));
  };

  // A new value from the parent becomes the active/visible day (spec rule 2).
  // Clearing it (null) returns the calendar to today (spec rule 11).
  useEffect(() => {
    if (value) {
      setActive(value);
      setViewMonth(monthStart(value));
    } else if (previousValue.current) {
      setActive(todayIso);
      setViewMonth(monthStart(todayIso));
    }
    previousValue.current = value;
  }, [value, todayIso]);

  // Keyboard moves may cross the month boundary — follow with the view and
  // keep DOM focus on the moved day (spec rule 5, no focus loss).
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-fkc-day="${target}"]`)?.focus();
  }, [viewMonth, active]);

  const parsedView = parseISODate(viewMonth)!;
  const monthCount = Math.max(1, Math.trunc(numberOfMonths) || 1);
  const months = useMemo(() => {
    const list: Array<{
      iso: ISODate;
      parsed: NonNullable<ReturnType<typeof parseISODate>>;
      grid: ISODate[];
      rows: ISODate[][];
    }> = [];
    for (let index = 0; index < monthCount; index++) {
      const iso = index === 0 ? viewMonth : monthStart(addMonths(viewMonth, index));
      const parsed = parseISODate(iso)!;
      const grid = buildMonthGrid(parsed.year, parsed.month, effectiveFirstDay);
      const rows: ISODate[][] = [];
      for (let i = 0; i < grid.length; i += 7) rows.push(grid.slice(i, i + 7));
      list.push({ iso, parsed, grid, rows });
    }
    return list;
  }, [viewMonth, monthCount, effectiveFirstDay]);
  const firstMonth = months[0]!;
  const allDays = months.flatMap((month) => month.grid);

  const focusDay = (day: ISODate) => {
    setActive(day);
    const month = monthStart(day);
    if (month !== viewMonth) setViewMonth(month);
    pendingFocus.current = day;
  };

  /** Single-step movement that skips disabled days (spec rule 6). */
  const step = (from: ISODate, delta: number): ISODate => {
    let next = addDays(from, delta);
    for (let i = 0; i < 400 && isDisabled(next); i++) next = addDays(next, delta);
    return isDisabled(next) ? from : next;
  };

  /** Month/year jumps land on the nearest enabled day of the target month (spec rules 6-7). */
  const jump = (from: ISODate, months: number): ISODate => {
    const target = addMonths(from, months);
    if (!isDisabled(target)) return target;
    const targetMonth = monthStart(target);
    for (let offset = 1; offset <= 31; offset++) {
      for (const candidate of [addDays(target, -offset), addDays(target, offset)]) {
        if (monthStart(candidate) !== targetMonth) continue;
        if (!isDisabled(candidate)) return candidate;
      }
    }
    return from;
  };

  const select = (day: ISODate) => {
    if (isDisabled(day)) return;
    onChange?.(day);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (!target.matches('[data-fkc-day]')) return;

    // Movement and selection start from the focused cell, which may differ from
    // the active day after toolbar navigation (spec rules 2-4).
    const origin = (target.getAttribute('data-fkc-day') as ISODate | null) ?? active;
    let next: ISODate | null = null;
    const rtl = isRtl(target);
    switch (event.key) {
      case 'ArrowLeft':
        next = step(origin, rtl ? 1 : -1); // RTL: the next day is on the left
        break;
      case 'ArrowRight':
        next = step(origin, rtl ? -1 : 1);
        break;
      case 'ArrowUp':
        next = step(origin, -7);
        break;
      case 'ArrowDown':
        next = step(origin, 7);
        break;
      case 'PageUp':
        next = event.shiftKey ? jump(origin, -12) : jump(origin, -1);
        break;
      case 'PageDown':
        next = event.shiftKey ? jump(origin, 12) : jump(origin, 1);
        break;
      case 'Home':
      case 'End': {
        const boundary = startOfWeek(origin, effectiveFirstDay);
        const candidate = event.key === 'Home' ? boundary : addDays(boundary, 6);
        next = isDisabled(candidate) ? null : candidate;
        break;
      }
      case 'Enter':
      case ' ':
        event.preventDefault(); // the day is a <button>: avoid the native click
        select(origin);
        return;
      default:
        return;
    }

    event.preventDefault();
    if (next && next !== origin) focusDay(next);
  };

  const navLabel = (key: 'prevMonth' | 'nextMonth') =>
    texts?.[key] ?? ctxTexts?.[`datepicker.${key}`] ?? DEFAULT_TEXTS[key];
  const todayLabel = texts?.today ?? ctxTexts?.['datepicker.today'] ?? DEFAULT_TEXTS.today;
  const monthLabel = texts?.month ?? ctxTexts?.['datepicker.month'] ?? DEFAULT_TEXTS.month;
  const yearLabel = texts?.year ?? ctxTexts?.['datepicker.year'] ?? DEFAULT_TEXTS.year;

  const goToMonth = (month: ISODate) => setViewMonth(month);

  // T1216: the year range comes from min/max. Without bounds we use a 100-year window
  // around today instead of the old fixed 1900–2100 range.
  const todayYear = parseISODate(todayIso)?.year ?? new Date().getUTCFullYear();
  const lowerYear = yearOf(min) ?? todayYear - 100;
  const upperYear = yearOf(max) ?? todayYear + 100;
  const commitYear = (year: number | null) => {
    if (year === null || !Number.isInteger(year)) return;
    if (year >= lowerYear && year <= upperYear) {
      goToMonth(monthStart(formatISODate({ year, month: parsedView.month, day: 1 })));
    }
  };

  const todayDisabled = isDisabled(todayIso);
  const goToday = () => {
    if (todayDisabled) return;
    setViewMonth(monthStart(todayIso));
    setActive(todayIso);
    pendingFocus.current = todayIso;
  };

  // The tab stop never leaves the visible grid and never lands on a disabled
  // day after toolbar navigation (spec rule 2). Days of the visible month win
  // over the leading/trailing outside cells.
  const inViewMonth = (day: ISODate) => parseISODate(day)?.month === parsedView.month;
  const enabled = (day: ISODate) => !isDisabled(day);
  const tabStop = allDays.includes(active)
    ? active
    : (firstMonth.grid.find((day) => inViewMonth(day) && enabled(day)) ??
      allDays.find(enabled) ??
      allDays[0]!);

  return (
    <div
      {...rest}
      ref={rootRef}
      className={['fkc-calendar', className].filter(Boolean).join(' ')}
      onKeyDown={onKeyDown}
      onMouseLeave={onDayHover ? () => onDayHover(null) : undefined}
    >
      <div className="fkc-calendar__toolbar">
        <button
          type="button"
          className="fkc-calendar__nav"
          data-fkc-nav="prev"
          aria-label={navLabel('prevMonth')}
          onClick={() => goToMonth(monthStart(addMonths(viewMonth, -1)))}
        >
          <Icon name="chevron-left" size="sm" directional />
        </button>
        <span className="fkc-calendar__select">
          <Select
            native
            size="sm"
            aria-label={monthLabel}
            value={String(parsedView.month)}
            options={Array.from({ length: 12 }, (_, index) => {
              const month = index + 1;
              return {
                value: String(month),
                label: formatISODateIntl(formatISODate({ year: parsedView.year, month, day: 1 }), {
                  locale: localeTag,
                  month: 'long'
                })
              };
            })}
            onChange={(value) => {
              const month = Number(value);
              if (!Number.isInteger(month) || month < 1 || month > 12) return;
              goToMonth(monthStart(formatISODate({ year: parsedView.year, month, day: 1 })));
            }}
          />
        </span>
        <NumberInput
          className="fkc-calendar__year"
          size="sm"
          showButtons={false}
          aria-label={yearLabel}
          min={yearOf(min)}
          max={yearOf(max)}
          format={{ useGrouping: false }}
          value={parsedView.year}
          onChange={commitYear}
        />
        <button
          type="button"
          className="fkc-calendar__nav"
          data-fkc-nav="next"
          aria-label={navLabel('nextMonth')}
          onClick={() => goToMonth(monthStart(addMonths(viewMonth, 1)))}
        >
          <Icon name="chevron-right" size="sm" directional />
        </button>
        <button
          type="button"
          className="fkc-calendar__today"
          disabled={todayDisabled}
          aria-disabled={todayDisabled ? 'true' : undefined}
          data-fkc-today-disabled={todayDisabled ? '' : undefined}
          onClick={goToday}
        >
          {todayLabel}
        </button>
      </div>

      <div className="fkc-calendar__months" data-fkc-months={String(monthCount)}>
        {months.map((month, monthIndex) => {
          const monthHeadingId = `${headingId}-${monthIndex}`;
          const firstCell = month.grid[0]!;
          return (
            <div className="fkc-calendar__month-panel" key={month.iso}>
              <span className="fkc-calendar__month fkc-visually-hidden" id={monthHeadingId}>
                {formatISODateIntl(month.iso, {
                  locale: localeTag,
                  month: 'long',
                  year: 'numeric'
                })}
              </span>
              <div
                className="fkc-calendar__grid"
                role="grid"
                aria-labelledby={label ? undefined : monthHeadingId}
                aria-label={label}
                data-fkc-first-day={String(effectiveFirstDay)}
              >
                <div className="fkc-calendar__header" role="row">
                  {showWeekNumbers ? (
                    <span className="fkc-calendar__week-spacer" aria-hidden="true" />
                  ) : null}
                  {Array.from({ length: 7 }, (_, index) => {
                    const cell = addDays(firstCell, index);
                    const long = formatISODateIntl(cell, { locale: localeTag, weekday: 'long' });
                    const short = formatISODateIntl(cell, { locale: localeTag, weekday: 'short' });
                    const narrow = formatISODateIntl(cell, {
                      locale: localeTag,
                      weekday: 'narrow'
                    });
                    return (
                      <span
                        key={index}
                        className="fkc-calendar__columnheader"
                        role="columnheader"
                        aria-label={long}
                      >
                        <abbr title={long}>
                          <span className="fkc-calendar__weekday fkc-calendar__weekday--short">
                            {short}
                          </span>
                          <span
                            className="fkc-calendar__weekday fkc-calendar__weekday--narrow"
                            aria-hidden="true"
                          >
                            {narrow}
                          </span>
                        </abbr>
                      </span>
                    );
                  })}
                </div>

                <div className="fkc-calendar__body" role="rowgroup">
                  {month.rows.map((row, rowIndex) => (
                    <div className="fkc-calendar__row" role="row" key={rowIndex}>
                      {showWeekNumbers ? (
                        <span className="fkc-calendar__week" role="rowheader">
                          {isoWeekNumber(row[0]!)}
                        </span>
                      ) : null}
                      {row.map((iso) => {
                        const parsed = parseISODate(iso)!;
                        const outside = parsed.month !== month.parsed.month;
                        const disabled = isDisabled(iso);
                        const selected = value === iso || (range && rangeEnd === iso);
                        const isToday = iso === todayIso;
                        const isActive = tabStop === iso;
                        const inRange = range && insideSpan(iso, value, rangeEnd);
                        const inPreview = range && insideSpan(iso, previewStart, previewEnd);
                        return (
                          <button
                            key={iso}
                            type="button"
                            role="gridcell"
                            className="fkc-calendar__day"
                            data-fkc-day={iso}
                            data-fkc-outside={outside ? '' : undefined}
                            data-fkc-today={isToday ? '' : undefined}
                            data-fkc-range-start={range && value === iso ? '' : undefined}
                            data-fkc-range-end={range && rangeEnd === iso ? '' : undefined}
                            data-fkc-in-range={inRange ? '' : undefined}
                            data-fkc-range-preview={inPreview ? '' : undefined}
                            tabIndex={isActive ? 0 : -1}
                            aria-selected={selected ? 'true' : undefined}
                            aria-current={isToday ? 'date' : undefined}
                            aria-disabled={disabled ? 'true' : undefined}
                            onMouseEnter={onDayHover ? () => onDayHover(iso) : undefined}
                            onClick={() => {
                              if (disabled) return;
                              focusDay(iso);
                              select(iso);
                            }}
                          >
                            {parsed.day}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

CalendarGrid.displayName = 'CalendarGrid';
