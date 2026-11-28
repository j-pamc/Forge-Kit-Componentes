'use client';

/** @deprecated Use `<DatePicker mode="range" … />` instead (spec/components/DateRangePicker.md). */

import type { CSSProperties, HTMLAttributes } from 'react';
import { DatePicker, type DateRange, type DateRangePreset } from './DatePicker';
import type { CalendarGridProps } from './CalendarGrid';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import type { ISODate } from '@forgekc/core';
import { colorStyle } from './color-props';

export type { DateRange } from './DatePicker';

/** Parts declared in `DateRangePicker/component.json` that DatePicker also renders. */
export type DateRangePickerPart = 'fields' | 'field' | 'presets' | 'preset' | 'clear' | 'panel';
type DateRangePickerPartsProps = PartsProps<DateRangePickerPart>;

export interface DateRangePickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>,
    DateRangePickerPartsProps {
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** Selected range `{ start, end }` (controlled). */
  value?: DateRange;
  /** Called with the new range. */
  onChange?: (value: DateRange) => void;
  /** Quick ranges with consumer-provided labels (no keys of ours). */
  presets?: { label: string; start: ISODate; end: ISODate }[];
  /** Calendar always visible, no popover (spec rule 9). */
  inline?: boolean;
  /** Shows a clear button. */
  clearable?: boolean;
  disabled?: boolean;
  /** Control height, like Input (default md). */
  size?: 'sm' | 'md' | 'lg';
  /** BCP-47 tag for month and weekday names. */
  locale?: string;
  /** Name for the whole control (role=group). */
  label?: string;
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the message when errorMessage is absent. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Marks both fields as required (native `required` on the segments). */
  required?: boolean;
  /** Form field name; hidden inputs submit the ISO start and end dates (repeated name). */
  name?: string;
  /** Read-only: the value can be read, focused and copied but not changed. */
  readOnly?: boolean;
  texts?: {
    open?: string;
    clear?: string;
    start?: string;
    end?: string;
    day?: string;
    month?: string;
    year?: string;
  };
  /** Overrides today (useful in tests). */
  today?: CalendarGridProps['today'];
  /** Month shown first when there is no value. */
  defaultMonth?: CalendarGridProps['defaultMonth'];
  /** Earliest selectable date. */
  min?: CalendarGridProps['min'];
  /** Latest selectable date. */
  max?: CalendarGridProps['max'];
  /** Dates that cannot be selected. */
  disabledDates?: CalendarGridProps['disabledDates'];
  /** Weekdays that cannot be selected, 0 = Sunday .. 6 = Saturday. */
  disabledDays?: CalendarGridProps['disabledDays'];
  /** First weekday of the grid, 0 = Sunday .. 6 = Saturday. */
  firstDayOfWeek?: CalendarGridProps['firstDayOfWeek'];
  /** Shows the ISO week number column. */
  showWeekNumbers?: CalendarGridProps['showWeekNumbers'];
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/**
 * @deprecated Use `<DatePicker mode="range" … />` instead. This wrapper maps every old prop
 * (including `presets` with `start`/`end`) onto the range mode of DatePicker and keeps the
 * `fkc-date-range-picker` root class for consumer CSS; it will be removed in the next major
 * version.
 */
export function DateRangePicker(inputProps: DateRangePickerProps) {
  const props = useDefaults('DateRangePicker', inputProps);
  const part = useParts<DateRangePickerPart>('date-range-picker', props);
  const {
    presets,
    // Consumed by useParts; mapped onto DatePicker's own parts below.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;

  const mappedPresets: DateRangePreset[] | undefined = presets?.map((preset) => ({
    label: preset.label,
    value: { start: preset.start, end: preset.end }
  }));

  // DatePicker owns the DOM for these parts; forward our part classes/styles into
  // its classNames/styles so consumer customisation reaches the rendered elements.
  // part() already includes the legacy `fkc-date-range-picker__*` alias classes.
  const classNames: Record<string, string> = {};
  const styles: Record<string, CSSProperties> = {};
  for (const name of ['fields', 'field', 'presets', 'preset', 'clear', 'panel'] as const) {
    const mapped = part(name);
    if (mapped.className) classNames[name] = mapped.className;
    if (mapped.style) styles[name] = mapped.style;
  }
  const root = part('root', { style: colorStyle('date-range-picker', props.color, props.background) });

  return (
    <DatePicker
      {...rest}
      mode="range"
      presets={mappedPresets}
      className={root.className}
      style={root.style}
      classNames={classNames}
      styles={styles}
      unstyled={unstyled}
      tooltip={tooltip}
    />
  );
}

DateRangePicker.displayName = 'DateRangePicker';
