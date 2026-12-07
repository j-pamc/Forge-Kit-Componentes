'use client';

import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent
} from 'react';
import { useForgeKC } from './context';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { FieldMessages, useFieldMeta } from './field-meta';
import { CalendarGrid, type CalendarGridProps } from './CalendarGrid';
import { Divider } from './Divider';
import { Popover } from './Popover';
import { Icon } from './Icon';
import { compareISODate, messagesFor, type ISODate } from '@forgekc/core';
import {
  EMPTY_SEGMENTS,
  MAX_LENGTH,
  assemble,
  inRange,
  isComplete,
  localeShape,
  sanitize,
  segmentsFrom,
  type Part,
  type Segments
} from './date-field';

export type DatePickerMode = 'single' | 'range';
export type DatePickerPart =
  | 'label'
  | 'panel'
  | 'wrap'
  | 'segment'
  | 'separator'
  | 'toggle'
  | 'clear'
  | 'presets'
  | 'preset'
  | 'fields'
  | 'field'
  | 'popover-body'
  | 'range-inline';
type DatePickerPartsProps = PartsProps<DatePickerPart>;

export interface DateRange {
  start: ISODate | null;
  end: ISODate | null;
}

export interface DatePreset {
  label: string;
  date: ISODate;
}

export interface DateRangePreset {
  label: string;
  value: DateRange;
}

export interface DatePickerTexts {
  open?: string;
  clear?: string;
  day?: string;
  month?: string;
  year?: string;
  start?: string;
  end?: string;
  today?: string;
  prevMonth?: string;
  nextMonth?: string;
}

/**
 * A date field in a root `<div>` (single) or a two-field group in range mode. `className`, `style`
 * and every other DOM prop land on the root; `id`, `autoComplete`, `inputMode` and the `aria-*`
 * attributes passed by FormField stay on the root/inner control as today, while `name` submits the
 * selected ISO date(s) through hidden inputs.
 */
interface DatePickerCommonProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    DatePickerPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** Shows a clear button. */
  clearable?: boolean;
  disabled?: boolean;
  /** Control height, like Input (default md). */
  size?: 'sm' | 'md' | 'lg';
  /** BCP-47 tag (defaults to provider regional.locale → en). */
  locale?: string;
  /** Group name for the segment group (otherwise each segment is named). */
  label?: string;
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the message when errorMessage is absent. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Marks the field as required (native `required` on the segments). */
  required?: boolean;
  /** Form field name; hidden inputs submit the selected ISO date(s). */
  name?: string;
  /** Read-only: the value can be read, focused and copied but not changed. */
  readOnly?: boolean;
  texts?: DatePickerTexts;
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
  /** First weekday of the grid, 0 = Sunday .. 6 = Saturday (defaults from the locale). */
  firstDayOfWeek?: CalendarGridProps['firstDayOfWeek'];
  /** Shows the ISO week number column. */
  showWeekNumbers?: CalendarGridProps['showWeekNumbers'];
  /** Months drawn side by side in the calendar (default 1); they stack when the space is narrow. */
  numberOfMonths?: CalendarGridProps['numberOfMonths'];
  /** Per-instance shortcut overrides keyed by action (`today` in the calendar); `false` disables one. */
  shortcuts?: CalendarGridProps['shortcuts'];
  /** Keep the calendar in the page flow instead of a popover. */
  inline?: boolean;
}

export interface DatePickerSingleProps extends DatePickerCommonProps {
  mode?: 'single';
  /** Selected ISO date or `null` (controlled). */
  value?: ISODate | null;
  /** Initial date when uncontrolled. */
  defaultValue?: ISODate | null;
  /** null = cleared. */
  onChange?: (date: ISODate | null) => void;
  /** Shortcut buttons that set the date (e.g. Today, Next Monday). */
  presets?: DatePreset[];
}

export interface DatePickerRangeProps extends DatePickerCommonProps {
  mode: 'range';
  /** Selected range `{ start, end }` (controlled). */
  value?: DateRange;
  /** Initial range when uncontrolled. */
  defaultValue?: DateRange;
  /** Called with the new range. */
  onChange?: (value: DateRange) => void;
  /** Quick ranges shown beside the calendar, with consumer-provided labels. */
  presets?: DateRangePreset[];
}

export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps;

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('datepicker');

const EMPTY_RANGE: DateRange = { start: null, end: null };

function calendarTexts(texts: DatePickerTexts | undefined) {
  return {
    today: texts?.today,
    prevMonth: texts?.prevMonth,
    nextMonth: texts?.nextMonth,
    month: texts?.month,
    year: texts?.year
  };
}

function DatePickerSingle(inputProps: DatePickerSingleProps) {
  const partOf = useParts<DatePickerPart>('date-picker', inputProps);
  const {
    mode: _mode,
    value: valueProp,
    defaultValue,
    onChange,
    clearable = true,
    disabled = false,
    size = 'md',
    locale,
    label,
    hint,
    error,
    errorMessage,
    required = false,
    name,
    readOnly = false,
    texts,
    today,
    defaultMonth,
    min,
    max,
    disabledDates,
    disabledDays,
    firstDayOfWeek,
    showWeekNumbers,
    numberOfMonths,
    shortcuts,
    presets,
    inline = false,
    color,
    background,
    fullWidth = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = inputProps;
  const { config, texts: ctxTexts } = useForgeKC();
  const regional = config?.['regional'] as { locale?: string } | undefined;
  const localeTag = locale ?? regional?.locale ?? 'en';

  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('DatePicker', rootRef, color, background);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelMounted, setPanelMounted] = useState(false);
  const { order, separator } = useMemo(() => localeShape(localeTag), [localeTag]);

  const value = valueProp === undefined ? (defaultValue ?? null) : valueProp;
  const [segments, setSegments] = useState<Segments>(() => segmentsFrom(value));
  const [committed, setCommitted] = useState<ISODate | null>(value ?? null);
  const singleMounted = useRef(false);
  const [invalid, setInvalid] = useState(false);
  const [open, setOpen] = useState(false);
  const meta = useFieldMeta({ hint, error, errorMessage }, { alsoInvalid: invalid });
  const isInvalid = meta.invalid;

  // The parent's value is the source of truth (spec rule 4).
  useEffect(() => {
    if (valueProp === undefined && !singleMounted.current) {
      singleMounted.current = true;
      return;
    }
    singleMounted.current = true;
    setCommitted(valueProp ?? null);
    setSegments(segmentsFrom(valueProp ?? null));
    setInvalid(false);
  }, [valueProp]);

  // A disabled picker cannot keep its popup open.
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  // Open: focus the calendar's active day (APG dialog, spec rule 6).
  // The Portal mounts its content in a second commit, so this waits for the
  // panel to exist — running after the surface's own focus effect (tree order).
  useEffect(() => {
    if (!open || !panelMounted) return;
    panelRef.current?.querySelector<HTMLElement>('.fkc-calendar__day[tabindex="0"]')?.focus();
  }, [open, panelMounted]);

  const focusPart = (part: Part) =>
    wrapRef.current?.querySelector<HTMLElement>(`[data-fkc-part="${part}"]`)?.focus();

  const labelFor = (part: Part) =>
    texts?.[part] ?? ctxTexts?.[`datepicker.${part}`] ?? DEFAULT_TEXTS[part];
  const openLabel = texts?.open ?? ctxTexts?.['datepicker.open'] ?? DEFAULT_TEXTS.open;
  const clearLabel = texts?.clear ?? ctxTexts?.['datepicker.clear'] ?? DEFAULT_TEXTS.clear;

  // A typed date the calendar would refuse (before min, after max, in disabledDates) is invalid too.
  const refuses = (iso: ISODate): boolean =>
    (min !== undefined && compareISODate(iso, min) < 0) ||
    (max !== undefined && compareISODate(iso, max) > 0) ||
    Boolean(disabledDates?.includes(iso));

  const commit = (): boolean => {
    if (readOnly) return false;
    if (!isComplete(segments)) return false;
    const iso = assemble(segments);
    if (!iso || refuses(iso)) {
      setInvalid(true); // visible error, text untouched (ADR-0003)
      return false;
    }
    setInvalid(false);
    setSegments(segmentsFrom(iso));
    setCommitted(iso);
    onChange?.(iso);
    return true;
  };

  const onSegmentChange = (part: Part, raw: string) => {
    if (readOnly) return;
    const digits = sanitize(part, raw);
    const next = { ...segments, [part]: digits };
    setSegments(next);
    if (invalid) setInvalid(false);

    const isLast = order[order.length - 1] === part;
    if (digits.length === MAX_LENGTH[part] && inRange(part, digits) && isLast) {
      // completing the last segment commits on the fly (spec rule 3)
      if (isComplete(next)) {
        const iso = assemble(next);
        if (iso && !refuses(iso)) {
          setInvalid(false);
          setSegments(segmentsFrom(iso));
          setCommitted(iso);
          onChange?.(iso);
        } else {
          setInvalid(true);
        }
      }
    }
    if (digits.length === MAX_LENGTH[part] && inRange(part, digits) && !isLast) {
      focusPart(order[order.indexOf(part) + 1]!); // auto-advance (spec rule 2)
    }
  };

  const onSegmentKeyDown = (part: Part, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setSegments(segmentsFrom(committed));
      setInvalid(false);
      return;
    }
    if (event.key === 'Backspace' && segments[part] === '') {
      const index = order.indexOf(part);
      if (index > 0) {
        event.preventDefault();
        focusPart(order[index - 1]!);
      }
    }
  };

  const clear = () => {
    if (readOnly) return;
    setSegments(EMPTY_SEGMENTS);
    setCommitted(null);
    setInvalid(false);
    setOpen(false);
    onChange?.(null);
    focusPart(order[0]!);
  };

  const selectDay = (day: ISODate) => {
    if (readOnly) return;
    setSegments(segmentsFrom(day));
    setCommitted(day);
    setInvalid(false);
    onChange?.(day);
    setOpen(false);
    if (!inline) focusPart(order[0]!); // focus returns to the field (APG dialog)
  };

  const usePreset = (preset: DatePreset) => {
    if (readOnly) return;
    setSegments(segmentsFrom(preset.date));
    setCommitted(preset.date);
    setInvalid(false);
    onChange?.(preset.date);
  };

  const calendarProps = {
    today,
    defaultMonth,
    min,
    max,
    disabledDates,
    disabledDays,
    firstDayOfWeek,
    showWeekNumbers,
    numberOfMonths,
    shortcuts,
    locale: localeTag,
    texts: calendarTexts(texts)
  };

  const root = partOf('root', { style: colorStyle('date-picker', color, background) });

  // Inline single mode: the grid without the field.
  if (inline) {
    return withTooltip(
      <div
        {...rest}
        {...root}
        ref={rootRef}
        data-fkc-mode="single"
        data-fkc-inline=""
        data-fkc-full={fullWidth ? '' : undefined}
        data-fkc-invalid={isInvalid ? '' : undefined}
        data-fkc-disabled={disabled ? '' : undefined}
        data-fkc-readonly={readOnly ? '' : undefined}
        data-fkc-size={size}
      >
        <div {...partOf('panel')}>
          <CalendarGrid
            {...calendarProps}
            value={committed}
            onChange={selectDay}
            label={label}
          />
        </div>
      </div>,
      tooltip
    );
  }

  const toggle = (
    <button
      type="button"
      className={partOf('toggle').className}
      aria-label={openLabel}
      aria-haspopup={disabled ? 'dialog' : undefined}
      aria-expanded={disabled ? false : undefined}
      disabled={disabled}
    >
      <Icon name="calendar" size="sm" />
    </button>
  );

  return withTooltip(
    <div
      {...rest}
      {...root}
      ref={rootRef}
      data-fkc-mode="single"
      data-fkc-open={open ? '' : undefined}
      data-fkc-full={fullWidth ? '' : undefined}
      data-fkc-invalid={isInvalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-readonly={readOnly ? '' : undefined}
      data-fkc-size={size}
    >
      {label ? (
        <span {...partOf('label')}>
          {label}
          {required ? (
            <span className="fkc-form-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </span>
      ) : null}
      <div
        ref={wrapRef}
        {...partOf('wrap')}
        role={label ? 'group' : undefined}
        aria-label={label}
        aria-describedby={meta.describedBy}
        data-fkc-readonly={readOnly ? '' : undefined}
      >
        {order.map((part, index) => (
          <Fragment key={part}>
            {index > 0 ? (
              <span {...partOf('separator')} aria-hidden="true">
                {separator}
              </span>
            ) : null}
            <input
              {...partOf('segment')}
              data-fkc-part={part}
              aria-label={labelFor(part)}
              aria-invalid={isInvalid ? 'true' : undefined}
              aria-describedby={meta.describedBy}
              inputMode="numeric"
              autoComplete="off"
              placeholder={part === 'year' ? 'yyyy' : part === 'month' ? 'mm' : 'dd'}
              disabled={disabled}
              required={required && index === 0}
              readOnly={readOnly}
              maxLength={MAX_LENGTH[part]}
              value={segments[part]}
              onChange={(event) => onSegmentChange(part, event.target.value)}
              onKeyDown={(event) => onSegmentKeyDown(part, event)}
            />
          </Fragment>
        ))}
        {clearable && !readOnly && committed !== null ? (
          <button type="button" {...partOf('clear')} aria-label={clearLabel} disabled={disabled} onClick={clear}>
            <Icon name="x" size="sm" />
          </button>
        ) : null}
        {disabled ? (
          toggle
        ) : (
          <Popover
            open={open}
            onOpenChange={setOpen}
            trigger={toggle}
            placement="bottom-start"
            offset={4}
            arrow={false}
          >
            <div
              ref={(node) => {
                panelRef.current = node;
                setPanelMounted(Boolean(node));
              }}
              {...partOf('panel')}
            >
              <CalendarGrid {...calendarProps} value={committed} onChange={selectDay} label={label} />
            </div>
          </Popover>
        )}
      </div>

      {name ? <input type="hidden" name={name} value={committed ?? ''} /> : null}

      <FieldMessages meta={meta} hint={hint} />

      {presets && presets.length > 0 ? (
        <div {...partOf('presets')}>
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              {...partOf('preset')}
              disabled={disabled || readOnly}
              onClick={() => usePreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>,
    tooltip
  );
}

type Which = 'start' | 'end';
type FieldState = 'start' | 'end' | null;

function DatePickerRange(inputProps: DatePickerRangeProps) {
  const partOf = useParts<DatePickerPart>('date-picker', inputProps);
  const {
    mode: _mode,
    value: valueProp,
    defaultValue,
    onChange,
    presets,
    inline = false,
    clearable = true,
    disabled = false,
    size = 'md',
    locale,
    label,
    hint,
    error,
    errorMessage,
    required = false,
    name,
    readOnly = false,
    texts,
    today,
    defaultMonth,
    min,
    max,
    disabledDates,
    disabledDays,
    firstDayOfWeek,
    showWeekNumbers,
    numberOfMonths,
    shortcuts,
    color,
    background,
    fullWidth = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = inputProps;
  const { config, texts: ctxTexts } = useForgeKC();
  const regional = config?.['regional'] as { locale?: string } | undefined;
  const localeTag = locale ?? regional?.locale ?? 'en';

  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('DatePicker', rootRef, color, background);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const { order, separator } = useMemo(() => localeShape(localeTag), [localeTag]);

  const value = valueProp ?? defaultValue;
  const rangeMounted = useRef(false);
  const [startSegs, setStartSegs] = useState<Segments>(() => segmentsFrom(value?.start));
  const [endSegs, setEndSegs] = useState<Segments>(() => segmentsFrom(value?.end));
  const [committed, setCommitted] = useState<DateRange>(() => ({
    start: value?.start ?? null,
    end: value?.end ?? null
  }));
  const [invalidField, setInvalidField] = useState<FieldState>(null);
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState<Which>('start');
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<ISODate | null>(null);
  const meta = useFieldMeta(
    { hint, error, errorMessage },
    { alsoInvalid: Boolean(invalidField) }
  );

  // The parent's value is the source of truth (deps on the civil days, not on
  // the object identity — tests pass inline literals).
  useEffect(() => {
    if (valueProp === undefined && !rangeMounted.current) {
      rangeMounted.current = true;
      return;
    }
    rangeMounted.current = true;
    const next: DateRange = { start: valueProp?.start ?? null, end: valueProp?.end ?? null };
    setCommitted(next);
    setStartSegs(segmentsFrom(next.start));
    setEndSegs(segmentsFrom(next.end));
    setInvalidField(null);
  }, [valueProp?.start, valueProp?.end]);

  // A disabled picker cannot keep its popup open.
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  // Open: focus the calendar's active day (APG dialog, spec rule 4). The
  // Portal mounts in a second commit and switching picking mode swaps the
  // panel, so the panel element itself is a dependency.
  useEffect(() => {
    if (inline || !open || !panel) return;
    panel.querySelector<HTMLElement>('.fkc-calendar__day[tabindex="0"]')?.focus();
  }, [inline, open, panel]);

  const focusPart = (which: Which, part: Part) =>
    rootRef.current
      ?.querySelector<HTMLElement>(`[data-fkc-field="${which}"] [data-fkc-part="${part}"]`)
      ?.focus();

  const openLabel = texts?.open ?? ctxTexts?.['datepicker.open'] ?? DEFAULT_TEXTS.open;
  const clearLabel = texts?.clear ?? ctxTexts?.['datepicker.clear'] ?? DEFAULT_TEXTS.clear;
  const labelFor = (key: 'start' | 'end' | Part) =>
    texts?.[key] ?? ctxTexts?.[`datepicker.${key}`] ?? DEFAULT_TEXTS[key];

  const apply = (next: DateRange) => {
    setCommitted(next);
    setStartSegs(segmentsFrom(next.start));
    setEndSegs(segmentsFrom(next.end));
    setInvalidField(null);
    onChange?.(next);
  };

  /** Strict commit with the cross-field order rule (spec rule 2). */
  const commit = (which: Which, segs: Segments): boolean => {
    if (readOnly) return false;
    if (!isComplete(segs)) return false;
    const iso = assemble(segs);
    if (!iso) {
      setInvalidField(which);
      return false;
    }
    if (which === 'start' && committed.end && compareISODate(iso, committed.end) > 0) {
      setInvalidField('start');
      return false;
    }
    if (which === 'end' && committed.start && compareISODate(iso, committed.start) < 0) {
      setInvalidField('end');
      return false;
    }
    apply(
      which === 'start' ? { start: iso, end: committed.end } : { start: committed.start, end: iso }
    );
    return true;
  };

  const onSegmentChange = (which: Which, part: Part, raw: string) => {
    if (readOnly) return;
    const digits = sanitize(part, raw);
    const current = which === 'start' ? startSegs : endSegs;
    const next = { ...current, [part]: digits };
    (which === 'start' ? setStartSegs : setEndSegs)(next);
    if (invalidField === which) setInvalidField(null);

    const full = digits.length === MAX_LENGTH[part] && inRange(part, digits);
    const isLast = order[order.length - 1] === part;
    if (full && isLast) {
      commit(which, next); // completing the last segment commits on the fly
    } else if (full && !isLast) {
      focusPart(which, order[order.indexOf(part) + 1]!); // auto-advance (spec rule 1)
    }
  };

  const onSegmentKeyDown = (which: Which, part: Part, event: KeyboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      commit(which, which === 'start' ? startSegs : endSegs);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      (which === 'start' ? setStartSegs : setEndSegs)(segmentsFrom(committed[which]));
      setInvalidField(null);
      return;
    }
    if (event.key === 'Backspace') {
      const current = which === 'start' ? startSegs : endSegs;
      if (current[part] === '') {
        const index = order.indexOf(part);
        if (index > 0) {
          event.preventDefault();
          focusPart(which, order[index - 1]!);
        }
      }
    }
  };

  const onToggleOpen = (which: Which, next: boolean) => {
    if (readOnly) return;
    if (next) {
      setPicking(which);
      setOpen(true);
    } else {
      setOpen(false);
      setHovered(null);
    }
  };

  const pickDay = (day: ISODate) => {
    if (readOnly || disabled) return;
    // Picking the end first (no start yet) starts the range instead of producing an end-only value.
    if (picking === 'start' || !committed.start) {
      const end = committed.end && compareISODate(day, committed.end) > 0 ? null : committed.end;
      apply({ start: day, end }); // order is never broken (spec rule 3)
      setPicking('end'); // stay open, now picking the end
      return;
    }
    const widened = Boolean(committed.start) && compareISODate(day, committed.start!) < 0;
    apply(widened ? { start: day, end: committed.end } : { start: committed.start, end: day });
    setPicking('start');
    setHovered(null);
    if (!inline) setOpen(false);
    focusPart(widened ? 'start' : 'end', order[0]!); // focus returns to the changed field
  };

  const clear = () => {
    if (readOnly || disabled) return;
    apply(EMPTY_RANGE);
    if (!inline) setOpen(false);
    focusPart('start', order[0]!); // the clear button unmounts: keep focus in the control
  };

  const usePreset = (preset: DateRangePreset) => {
    if (readOnly || disabled) return;
    apply(preset.value);
    if (!inline) setOpen(false);
  };

  const calendarProps = {
    today,
    defaultMonth,
    min,
    max,
    disabledDates,
    disabledDays,
    firstDayOfWeek,
    showWeekNumbers,
    numberOfMonths,
    shortcuts,
    locale: localeTag,
    texts: calendarTexts(texts)
  };

  const preview =
    hovered === null
      ? { start: null as ISODate | null, end: null as ISODate | null }
      : picking === 'start' && committed.end
        ? { start: hovered, end: committed.end }
        : { start: committed.start, end: hovered };

  const renderToggle = (which: Which) => {
    const inert = disabled || inline || readOnly;
    const button = (
      <button
        type="button"
        {...partOf('toggle')}
        aria-label={openLabel}
        aria-haspopup={inert ? 'dialog' : undefined}
        aria-expanded={inert ? false : undefined}
        disabled={inert}
      >
        <Icon name="calendar" size="sm" />
      </button>
    );
    if (inert) return button;
    return (
      <Popover
        open={open && picking === which}
        onOpenChange={(next) => onToggleOpen(which, next)}
        trigger={button}
        placement="bottom-start"
        offset={4}
        arrow={false}
      >
        <div
          ref={(node) => {
            panelRef.current = node;
            setPanel(node);
          }}
          {...partOf('panel')}
        >
          <div {...partOf('popover-body')}>
            {presetButtons}
            <CalendarGrid
              {...calendarProps}
              range
              value={committed.start}
              rangeEnd={committed.end}
              previewStart={preview.start}
              previewEnd={preview.end}
              onChange={pickDay}
              onDayHover={setHovered}
            />
          </div>
        </div>
      </Popover>
    );
  };

  const renderField = (which: Which) => {
    const segs = which === 'start' ? startSegs : endSegs;
    const fieldInvalid = invalidField === which || meta.invalid;
    return (
      <div
        {...partOf('field')}
        data-fkc-field={which}
        role="group"
        aria-label={labelFor(which)}
        aria-describedby={meta.describedBy}
        data-fkc-readonly={readOnly ? '' : undefined}
        aria-invalid={fieldInvalid ? 'true' : undefined}
      >
        {order.map((part, index) => (
          <Fragment key={part}>
            {index > 0 ? (
              <span {...partOf('separator')} aria-hidden="true">
                {separator}
              </span>
            ) : null}
            <input
              {...partOf('segment')}
              data-fkc-part={part}
              aria-label={labelFor(part)}
              aria-invalid={fieldInvalid ? 'true' : undefined}
              aria-describedby={meta.describedBy}
              inputMode="numeric"
              autoComplete="off"
              placeholder={part === 'year' ? 'yyyy' : part === 'month' ? 'mm' : 'dd'}
              disabled={disabled}
              required={required}
              readOnly={readOnly}
              maxLength={MAX_LENGTH[part]}
              value={segs[part]}
              onChange={(event) => onSegmentChange(which, part, event.target.value)}
              onKeyDown={(event) => onSegmentKeyDown(which, part, event)}
            />
          </Fragment>
        ))}
        {inline ? null : renderToggle(which)}
      </div>
    );
  };

  const hasValue = committed.start !== null || committed.end !== null;

  const presetButtons =
    presets && presets.length > 0 ? (
      <div {...partOf('presets')}>
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            {...partOf('preset')}
            disabled={disabled || readOnly}
            onClick={() => usePreset(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>
    ) : null;

  const root = partOf('root', {
    className: 'fkc-date-picker--range',
    style: colorStyle('date-picker', color, background)
  });

  return withTooltip(
    <div
      {...rest}
      {...root}
      ref={rootRef}
      data-fkc-mode="range"
      data-fkc-full={fullWidth ? '' : undefined}
      data-fkc-invalid={invalidField || meta.invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-readonly={readOnly ? '' : undefined}
      data-fkc-inline={inline ? '' : undefined}
      data-fkc-size={size}
    >
      {label ? (
        <span {...partOf('label')}>
          {label}
          {required ? (
            <span className="fkc-form-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </span>
      ) : null}
      <div
        {...partOf('fields')}
        role={label ? 'group' : undefined}
        aria-label={label}
        data-fkc-readonly={readOnly ? '' : undefined}
      >
        {renderField('start')}
        <Divider orientation="vertical" spacing="none" />
        {renderField('end')}
        {clearable && hasValue && !readOnly ? (
          <button
            type="button"
            {...partOf('clear')}
            aria-label={clearLabel}
            disabled={disabled}
            onClick={clear}
          >
            <Icon name="x" size="sm" />
          </button>
        ) : null}
      </div>

      {name
        ? (['start', 'end'] as Which[]).map((which) => (
            <input key={which} type="hidden" name={name} value={committed[which] ?? ''} />
          ))
        : null}

      <FieldMessages meta={meta} hint={hint} />

      {!inline && !open ? presetButtons : null}

      {inline ? (
        <div {...partOf('range-inline')}>
          {presetButtons}
          <div
            ref={(node) => {
              panelRef.current = node;
              setPanel(node);
            }}
            {...partOf('panel')}
          >
            <CalendarGrid
              {...calendarProps}
              range
              value={committed.start}
              rangeEnd={committed.end}
              previewStart={preview.start}
              previewEnd={preview.end}
              onChange={pickDay}
              onDayHover={setHovered}
            />
          </div>
        </div>
      ) : null}
    </div>,
    tooltip
  );
}

/**
 * One date control with two modes: `single` (the typeable field + popover calendar) and
 * `range` (two fields + one shared calendar). `inline` renders the calendar in the page
 * flow; in single mode that is the bare calendar (no field).
 */
export function DatePicker(inputProps: DatePickerProps) {
  const props = useDefaults('DatePicker', inputProps);
  if (props.mode === 'range') return <DatePickerRange {...(props as DatePickerRangeProps)} />;
  return <DatePickerSingle {...(props as DatePickerSingleProps)} />;
}

DatePicker.displayName = 'DatePicker';
