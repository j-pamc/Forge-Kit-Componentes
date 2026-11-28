'use client';

/** @deprecated Use `<DatePicker inline … />` instead (spec/components/Calendar.md). */

import { useRef, type HTMLAttributes } from 'react';
import { CalendarGrid } from './CalendarGrid';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';
import type { ISODate } from '@forgekc/core';

/** Parts declared in `Calendar/component.json`; CalendarGrid renders them internally. */
export type CalendarPart =
  | 'toolbar'
  | 'nav'
  | 'month'
  | 'months'
  | 'month-panel'
  | 'grid'
  | 'header'
  | 'columnheader'
  | 'weekday'
  | 'row'
  | 'week'
  | 'day'
  | 'today';
type CalendarPartsProps = PartsProps<CalendarPart>;

export interface CalendarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>,
    CalendarPartsProps {
  /** Selected day (civil ISO date, ADR-0003). */
  value?: ISODate | null;
  /** Called with the selected ISO date. */
  onChange?: (date: ISODate) => void;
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
  /** 0 = Sunday .. 6 = Saturday (defaults from the locale). */
  firstDayOfWeek?: number;
  /** Shows the ISO week number column. */
  showWeekNumbers?: boolean;
  /** BCP-47 tag for the Intl labels (defaults to provider regional.locale → en). */
  locale?: string;
  /** Accessible name for the grid (otherwise it is labelled by the month heading). */
  label?: string;
  /** Months rendered together (default 1); they stack when the calendar is narrow. */
  numberOfMonths?: number;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Per-instance shortcut overrides keyed by action; `false` disables an action. */
  shortcuts?: ComponentShortcutsProp;
  texts?: { today?: string; prevMonth?: string; nextMonth?: string; month?: string; year?: string };
}

/**
 * @deprecated Use `<DatePicker inline … />` instead. This wrapper renders the shared
 * calendar grid directly and keeps the `fkc-calendar` root class for consumer CSS; it will be
 * removed in the next major version.
 */
export function Calendar(inputProps: CalendarProps) {
  const props = useDefaults('Calendar', inputProps);
  const part = useParts<CalendarPart>('calendar', props);
  const {
    value = null,
    onChange,
    today,
    defaultMonth,
    min,
    max,
    disabledDates,
    disabledDays,
    firstDayOfWeek,
    showWeekNumbers,
    locale,
    label,
    numberOfMonths,
    texts,
    color,
    background,
    shortcuts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    // CalendarGrid is an internal function component without tooltip/ref forwarding.
    tooltip: _tooltip,
    ...rest
  } = props;
  // CalendarGrid does not forward a ref; without a DOM target the dev-only contrast
  // check is simply inert (as intended for this deprecated wrapper).
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Calendar', rootRef, color, background);
  const root = part('root', { style: colorStyle('calendar', color, background) });
  useComponentShortcuts(
    'Calendar',
    {
      today: {
        keys: 'Mod+Shift+C',
        handler: () => {
          const button = document.querySelector<HTMLButtonElement>('.fkc-calendar__today');
          if (button && !button.disabled) button.click();
        }
      }
    },
    shortcuts
  );

  return (
    <CalendarGrid
      {...rest}
      {...root}
      value={value}
      onChange={onChange}
      today={today}
      defaultMonth={defaultMonth}
      min={min}
      max={max}
      disabledDates={disabledDates}
      disabledDays={disabledDays}
      firstDayOfWeek={firstDayOfWeek}
      showWeekNumbers={showWeekNumbers}
      locale={locale}
      label={label}
      numberOfMonths={numberOfMonths}
      texts={texts}
    />
  );
}

Calendar.displayName = 'Calendar';
