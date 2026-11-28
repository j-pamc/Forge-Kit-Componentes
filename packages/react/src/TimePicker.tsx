'use client';

import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { Popover } from './Popover';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { messagesFor } from '@forgekc/core';

export type TimePickerFormat = '24h' | '12h';
export type TimePickerSize = 'sm' | 'md' | 'lg';
export type TimePickerPart =
  | 'label'
  | 'wrap'
  | 'segment'
  | 'separator'
  | 'actions'
  | 'clear'
  | 'toggle'
  | 'panel'
  | 'column'
  | 'column-label'
  | 'option'
  | 'now'
  | 'hint'
  | 'error';
type TimePickerPartsProps = PartsProps<TimePickerPart>;

type Part = 'hours' | 'minutes' | 'seconds' | 'period';
type Segments = Record<Part, string>;

export interface TimePickerTexts {
  group?: string;
  hours?: string;
  minutes?: string;
  seconds?: string;
  period?: string;
  am?: string;
  pm?: string;
  placeholderHours?: string;
  placeholderMinutes?: string;
  placeholderSeconds?: string;
  placeholderPeriod?: string;
  clear?: string;
  open?: string;
  now?: string;
}

const EMPTY_SEGMENTS: Segments = { hours: '', minutes: '', seconds: '', period: '' };

/**
 * A time field grouped in a root `<div>`. `className`, `style` and every other DOM prop land on
 * that root. There is no single native control: `id`, `name`, `autoComplete`, `inputMode` and the
 * `aria-*` attributes passed by FormField stay on the root group; `name` additionally feeds the
 * hidden input that submits the value.
 */
export interface TimePickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    TimePickerPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Controlled time as HH:mm or HH:mm:ss, or null when empty. */
  value?: string | null;
  /** Initial time when the field is uncontrolled. */
  defaultValue?: string | null;
  /** Receives the normalised time, or null while incomplete or out of range. */
  onChange?: (value: string | null) => void;
  /** Visible label for the field and the segment group. */
  label?: string;
  /** Supporting text shown under the field. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** Disables every segment. */
  disabled?: boolean;
  /** Value can be read, focused and copied but not changed (default false). */
  readOnly?: boolean;
  /** Marks the field as required for forms. */
  required?: boolean;
  /** Name of the hidden input that carries the value. */
  name?: string;
  /** Clock format: 24-hour or 12-hour (default 24h). */
  format?: TimePickerFormat;
  /** Shows the seconds segment (default false). */
  seconds?: boolean;
  /** Minutes changed per arrow key press (default 1). */
  step?: number;
  /** Earliest accepted time as HH:mm or HH:mm:ss. */
  min?: string;
  /** Latest accepted time as HH:mm or HH:mm:ss. */
  max?: string;
  /** Control height token (default md). */
  size?: TimePickerSize;
  /** Shows a clear button when the field has any content (default true). */
  clearable?: boolean;
  /** Overrides for the segment and clear labels (T1219). */
  texts?: TimePickerTexts;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('timePicker');

const two = (value: number) => String(value).padStart(2, '0');
const isDigit = (key: string) => /^\d$/.test(key);

const partsOf = (seconds: boolean, format: TimePickerFormat): Part[] => {
  const parts: Part[] = ['hours', 'minutes'];
  if (seconds) parts.push('seconds');
  if (format === '12h') parts.push('period');
  return parts;
};

const boundsOf = (part: Part, format: TimePickerFormat): { min: number; max: number } => {
  if (part === 'hours') return format === '12h' ? { min: 1, max: 12 } : { min: 0, max: 23 };
  if (part === 'period') return { min: 0, max: 1 };
  return { min: 0, max: 59 };
};

function segmentsFrom(
  value: string | null | undefined,
  format: TimePickerFormat,
  seconds: boolean
): Segments {
  if (!value) return EMPTY_SEGMENTS;
  const match = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(value.trim());
  if (!match) return EMPTY_SEGMENTS;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] ?? 0);
  if (hour < 0 || hour > 23 || minute > 59 || second > 59) return EMPTY_SEGMENTS;
  if (format === '12h') {
    return {
      hours: two(hour % 12 || 12),
      minutes: two(minute),
      seconds: seconds ? two(second) : '',
      period: hour >= 12 ? 'pm' : 'am'
    };
  }
  return {
    hours: two(hour),
    minutes: two(minute),
    seconds: seconds ? two(second) : '',
    period: ''
  };
}

function assemble(
  segments: Segments,
  format: TimePickerFormat,
  seconds: boolean
): string | null {
  const parts = partsOf(seconds, format);
  if (parts.some((part) => segments[part] === '')) return null;
  const hour = Number(segments.hours);
  const minute = Number(segments.minutes);
  const second = seconds ? Number(segments.seconds) : 0;
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || !Number.isInteger(second)) return null;
  const hourBounds = boundsOf('hours', format);
  if (hour < hourBounds.min || hour > hourBounds.max) return null;
  if (minute > 59 || second > 59) return null;
  if (format === '12h' && segments.period !== 'am' && segments.period !== 'pm') return null;
  const hour24 = format === '12h' ? (hour % 12) + (segments.period === 'pm' ? 12 : 0) : hour;
  return `${two(hour24)}:${two(minute)}${seconds ? `:${two(second)}` : ''}`;
}

const totalSeconds = (value: string): number | null => {
  const match = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] ?? 0);
};

const withinRange = (value: string, min?: string, max?: string): boolean => {
  const current = totalSeconds(value);
  if (current === null) return false;
  if (min) {
    const lower = totalSeconds(min);
    if (lower === null || current < lower) return false;
  }
  if (max) {
    const upper = totalSeconds(max);
    if (upper === null || current > upper) return false;
  }
  return true;
};

interface TimeOption {
  value: string;
  disabled: boolean;
}

export const TimePicker = forwardRef<HTMLDivElement, TimePickerProps>(function TimePicker(
  inputProps,
  ref
) {
  const props = useDefaults('TimePicker', inputProps);
  const part = useParts<TimePickerPart>('time-picker', props);
  const {
    value,
    defaultValue = null,
    onChange,
    label,
    hint,
    error,
    errorMessage,
    disabled = false,
    readOnly = false,
    fullWidth = false,
    required = false,
    name,
    format = '24h',
    seconds = false,
    step = 1,
    min,
    max,
    size = 'md',
    clearable = true,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const reactId = useId();
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('TimePicker', rootRef, color, background);
  const isControlled = value !== undefined;
  const [inner, setInner] = useState<string | null>(defaultValue ?? null);
  const current = isControlled ? (value ?? null) : inner;
  const [segments, setSegments] = useState<Segments>(() =>
    segmentsFrom(current, format, seconds)
  );
  const [open, setOpen] = useState(false);
  const [panelNode, setPanelNode] = useState<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  /** Segments at the moment the popup opened, restored by Escape (cancel). */
  const snapshotRef = useRef<Segments>(EMPTY_SEGMENTS);

  const parts = partsOf(seconds, format);
  const minuteStep = Number.isFinite(step) && step > 0 ? Math.trunc(step) : 1;

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    texts?.[key] ?? ctxTexts?.[`timePicker.${key}`] ?? DEFAULT_TEXTS[key];

  // The parent's value is the source of truth when controlled.
  useEffect(() => {
    if (!isControlled) return;
    setSegments(segmentsFrom(current, format, seconds));
    // current derives from value, which is the dependency that matters
  }, [current, format, seconds, isControlled]);

  useEffect(() => {
    if (disabled || readOnly) setOpen(false);
  }, [disabled, readOnly]);

  // The Popover mounts its portal in a second commit; panelNode makes these
  // effects run after the panel exists (and after the surface's own focus).
  const setPanelRef = useCallback((node: HTMLDivElement | null) => {
    panelRef.current = node;
    setPanelNode(node);
  }, []);

  // Opening the popup (or Alt+ArrowDown) lands focus on the first column's
  // selected option, so the arrow keys and Tab have a starting point.
  useEffect(() => {
    if (!open || !panelNode) return;
    panelNode.querySelector<HTMLElement>('[data-fkc-time-option][tabindex="0"]')?.focus();
  }, [open, panelNode]);

  // Keep the selected item centred in each scrollable column.
  useEffect(() => {
    if (!open || !panelNode) return;
    panelNode.querySelectorAll<HTMLElement>('[data-fkc-selected]').forEach((item) => {
      item.scrollIntoView?.({ block: 'center' });
    });
  }, [open, segments, panelNode]);

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const focusPart = (part: Part) => {
    rootRef.current?.querySelector<HTMLElement>(`[data-fkc-part="${part}"]`)?.focus();
  };

  const movePart = (part: Part, direction: 1 | -1) => {
    const index = parts.indexOf(part);
    if (index < 0) return;
    const next = parts[index + direction];
    if (next) focusPart(next);
  };

  const isRtl = () => {
    const node = rootRef.current;
    if (!node) return false;
    const scoped = node.closest('[dir]');
    const dir =
      scoped?.getAttribute('dir') ?? node.ownerDocument.documentElement.getAttribute('dir');
    return dir?.toLowerCase() === 'rtl';
  };

  /**
   * T1219: incomplete keystrokes never emit. Explicit clears (Backspace/clear button) emit
   * `null`; a complete value emits the normalised time (or `null` when it is outside bounds).
   */
  const commitSegments = (next: Segments, options?: { cleared?: boolean }) => {
    if (readOnly) return;
    setSegments(next);
    const empty = parts.every((part) => next[part] === '');
    if (empty || options?.cleared) {
      if (!isControlled) setInner(null);
      onChange?.(null);
      return;
    }
    if (!parts.every((part) => next[part] !== '')) return;
    const assembled = assemble(next, format, seconds);
    const output = assembled !== null && withinRange(assembled, min, max) ? assembled : null;
    if (!isControlled) setInner(output);
    onChange?.(output);
  };

  const openPopup = () => {
    if (disabled || readOnly) return;
    snapshotRef.current = segments;
    setOpen(true);
  };

  const closePopup = () => setOpen(false);

  /**
   * Escape is a true cancel: the segments return to the value they had when the
   * popup opened, and a controlled parent receives that value again.
   */
  const cancelPopup = () => {
    setOpen(false);
    focusPart(parts[0]!);
    const snapshot = snapshotRef.current;
    setSegments(snapshot);
    const restored = assemble(snapshot, format, seconds);
    const output = restored !== null && withinRange(restored, min, max) ? restored : null;
    const emitted = isControlled ? (value ?? null) : inner;
    if (emitted !== output) {
      if (!isControlled) setInner(output);
      onChange?.(output);
    }
  };

  const confirmPopup = () => {
    setOpen(false);
    // The list unmounts; keep focus in the field instead of losing it to <body>.
    focusPart(parts[0]!);
  };

  const optionValues = (part: Part): TimeOption[] => {
    if (part === 'period') {
      return [
        { value: 'am', disabled: isOptionDisabled(part, 'am') },
        { value: 'pm', disabled: isOptionDisabled(part, 'pm') }
      ];
    }
    const { min: lower, max: upper } = boundsOf(part, format);
    const delta = part === 'minutes' ? minuteStep : 1;
    const values: TimeOption[] = [];
    for (let value = lower; value <= upper; value += delta) {
      const text = two(value);
      values.push({ value: text, disabled: isOptionDisabled(part, text) });
    }
    return values;
  };

  /**
   * A value is disabled when the complete time it would produce is outside
   * min/max. While another segment is still empty it stays selectable, so the
   * user can fill the parts in any order.
   */
  function isOptionDisabled(part: Part, value: string): boolean {
    const candidateSegments = { ...segments, [part]: value };
    if (!parts.every((name) => candidateSegments[name] !== '')) return false;
    const candidate = assemble(candidateSegments, format, seconds);
    return candidate === null || !withinRange(candidate, min, max);
  }

  /** The item that owns the column's single tab stop (selected, else first enabled). */
  const tabStopOption = (part: Part, options: TimeOption[]): string | undefined => {
    const selected = options.find((option) => option.value === segments[part]);
    if (selected && !selected.disabled) return selected.value;
    return options.find((option) => !option.disabled)?.value;
  };

  const selectPart = (part: Part, value: string) => {
    if (disabled || readOnly) return;
    commitSegments({ ...segments, [part]: value });
  };

  const selectFromElement = (element: HTMLElement) => {
    const part = element.getAttribute('data-fkc-time-part') as Part | null;
    const value = element.getAttribute('data-fkc-time-value');
    if (part && value) selectPart(part, value);
  };

  const useNow = () => {
    if (disabled || readOnly) return;
    const now = new Date();
    let minute = now.getMinutes();
    if (minuteStep > 1) minute = Math.floor(minute / minuteStep) * minuteStep;
    const raw = `${two(now.getHours())}:${two(minute)}${
      seconds ? `:${two(now.getSeconds())}` : ''
    }`;
    commitSegments(segmentsFrom(raw, format, seconds));
  };

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelPopup();
      return;
    }

    const target = event.target as HTMLElement;
    const option = target.closest<HTMLElement>('[data-fkc-time-option]');
    if (!option) return;

    if (event.key === 'Tab' && panelNode) {
      const box = option.closest('[role="listbox"]');
      const columns = Array.from(panelNode.querySelectorAll('[role="listbox"]'));
      const index = box ? columns.indexOf(box) : -1;
      if (index >= 0) {
        const nextColumn = columns[index + (event.shiftKey ? -1 : 1)];
        if (nextColumn) {
          event.preventDefault();
          nextColumn
            .querySelector<HTMLElement>('[data-fkc-time-option][tabindex="0"]')
            ?.focus();
        } else if (!event.shiftKey) {
          // After the last column Tab lands on the Now button.
          event.preventDefault();
          panelNode.querySelector<HTMLElement>('.fkc-time-picker__now')?.focus();
        }
      }
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectFromElement(option);
      confirmPopup();
      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') {
      return;
    }

    event.preventDefault();
    const list = option.closest('[role="listbox"]');
    const items = Array.from(
      list?.querySelectorAll<HTMLButtonElement>('[data-fkc-time-option]') ?? []
    );
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) return;

    let next: HTMLButtonElement | undefined;
    if (event.key === 'Home') {
      next = enabled[0];
    } else if (event.key === 'End') {
      next = enabled[enabled.length - 1];
    } else {
      const index = enabled.indexOf(option as HTMLButtonElement);
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const from = index < 0 ? (direction > 0 ? -1 : 0) : index;
      next = enabled[(from + direction + enabled.length) % enabled.length];
    }
    if (!next) return;
    next.focus();
    selectFromElement(next);
  };

  const handleKeyDown = (part: Part, event: KeyboardEvent<HTMLSpanElement>) => {
    if (disabled) return;

    if (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      if (readOnly) return;
      if (event.key === 'ArrowDown') openPopup();
      else closePopup();
      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const forward = event.key === 'ArrowRight';
      movePart(part, (isRtl() ? (forward ? -1 : 1) : forward ? 1 : -1) as 1 | -1);
      return;
    }

    // Read-only: focus and copy still work, but no edit path runs.
    if (readOnly) return;

    if (event.key === 'Backspace') {
      event.preventDefault();
      if (segments[part] !== '') {
        commitSegments({ ...segments, [part]: '' }, { cleared: true });
        return;
      }
      const index = parts.indexOf(part);
      const previous = index > 0 ? parts[index - 1] : undefined;
      if (previous) {
        commitSegments({ ...segments, [previous]: '' }, { cleared: true });
        focusPart(previous);
      }
      return;
    }

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const direction = event.key === 'ArrowUp' ? 1 : -1;
      if (part === 'period') {
        const nextPeriod =
          segments.period === 'am' ? 'pm' : segments.period === 'pm' ? 'am' : direction > 0 ? 'am' : 'pm';
        commitSegments({ ...segments, period: nextPeriod });
        return;
      }
      const { min: lower, max: upper } = boundsOf(part, format);
      const delta = part === 'minutes' ? minuteStep : 1;
      const raw =
        segments[part] === ''
          ? direction > 0
            ? lower
            : upper
          : Number(segments[part]) + direction * delta;
      const span = upper - lower + 1;
      const wrapped = (((raw - lower) % span) + span) % span + lower;
      commitSegments({ ...segments, [part]: two(wrapped) });
      return;
    }

    if (part === 'period') {
      const key = event.key.toLowerCase();
      if (key === 'a') {
        event.preventDefault();
        commitSegments({ ...segments, period: 'am' });
      } else if (key === 'p') {
        event.preventDefault();
        commitSegments({ ...segments, period: 'pm' });
      }
      return;
    }

    if (!isDigit(event.key)) return;
    event.preventDefault();
    const existing = segments[part];
    const nextValue = existing.length >= 2 ? event.key : existing + event.key;
    commitSegments({ ...segments, [part]: nextValue });
    if (nextValue.length === 2) {
      const index = parts.indexOf(part);
      const following = parts[index + 1];
      if (following) focusPart(following);
    }
  };

  const labelFor = (part: Part) => {
    if (part === 'hours') return textOf('hours');
    if (part === 'minutes') return textOf('minutes');
    if (part === 'seconds') return textOf('seconds');
    return textOf('period');
  };

  const placeholderFor = (part: Part) => {
    if (part === 'hours') return textOf('placeholderHours');
    if (part === 'minutes') return textOf('placeholderMinutes');
    if (part === 'seconds') return textOf('placeholderSeconds');
    return textOf('placeholderPeriod');
  };

  const displayFor = (part: Part) => {
    if (part === 'period') {
      if (segments.period === 'am') return textOf('am');
      if (segments.period === 'pm') return textOf('pm');
      return placeholderFor(part);
    }
    return segments[part] || placeholderFor(part);
  };

  const nowFor = (part: Part) => {
    if (part === 'period') return segments.period === 'pm' ? 1 : 0;
    return Number(segments[part] || boundsOf(part, format).min);
  };

  const anyContent = parts.some((part) => segments[part] !== '');

  const clear = () => {
    if (readOnly) return;
    setSegments(EMPTY_SEGMENTS);
    if (!isControlled) setInner(null);
    onChange?.(null);
    focusPart(parts[0]!);
  };

  const assembled = assemble(segments, format, seconds);
  const complete = parts.every((part) => segments[part] !== '');
  const outOfRange = complete && (assembled === null || !withinRange(assembled, min, max));
  const errorText = typeof error === 'string' && error.length > 0 ? error : undefined;
  const message = errorMessage && errorMessage.length > 0 ? errorMessage : errorText;
  const invalid = error === true || Boolean(errorText) || Boolean(message) || outOfRange;
  const describedBy =
    [hint ? hintId : null, message ? errorId : null].filter(Boolean).join(' ') || undefined;
  const root = part('root', { style: colorStyle('time-picker', color, background) });
  const openLabel = textOf('open');
  const nowLabel = textOf('now');

  const toggleButton = (
    <button
      type="button"
      {...part('toggle')}
      aria-label={openLabel}
      aria-haspopup={disabled || readOnly ? 'dialog' : undefined}
      disabled={disabled || readOnly}
    >
      <span aria-hidden="true">
        <Icon name="clock" size="sm" />
      </span>
    </button>
  );

  const toggle =
    disabled || readOnly ? (
      toggleButton
    ) : (
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next) openPopup();
          else setOpen(false);
        }}
        trigger={toggleButton}
        placement="bottom-start"
        offset={4}
        arrow={false}
        aria-label={label ?? textOf('group')}
      >
        <div {...part('panel')} ref={setPanelRef} onKeyDown={handlePanelKeyDown}>
          <div className="fkc-time-picker__columns">
            {parts.map((column) => {
              const options = optionValues(column);
              const tabStop = tabStopOption(column, options);
              return (
                <div {...part('column')} key={column} data-fkc-time-column={column}>
                  <span {...part('column-label')} aria-hidden="true">
                    {labelFor(column)}
                  </span>
                  <div
                    className="fkc-time-picker__options"
                    role="listbox"
                    aria-label={labelFor(column)}
                  >
                    {options.map((option) => {
                      const selected = segments[column] === option.value;
                      const optionLabel =
                        column === 'period'
                          ? option.value === 'am'
                            ? textOf('am')
                            : textOf('pm')
                          : option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          {...part('option')}
                          role="option"
                          data-fkc-time-option=""
                          data-fkc-time-part={column}
                          data-fkc-time-value={option.value}
                          data-fkc-selected={selected ? '' : undefined}
                          aria-selected={selected ? 'true' : 'false'}
                          aria-disabled={option.disabled ? 'true' : undefined}
                          disabled={option.disabled}
                          tabIndex={option.value === tabStop ? 0 : -1}
                          onClick={() => selectPart(column, option.value)}
                        >
                          {optionLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <button type="button" {...part('now')} onClick={useNow}>
            {nowLabel}
          </button>
        </div>
      </Popover>
    );

  return withTooltip(
    <div
      {...rest}
      {...root}
      ref={setRootRef}
      role="group"
      aria-label={label ?? textOf('group')}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      data-fkc-size={size}
      data-fkc-full={fullWidth ? '' : undefined}
      data-fkc-invalid={invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-readonly={readOnly ? '' : undefined}
      data-fkc-open={open ? '' : undefined}
    >
      {label ? <span {...part('label')}>{label}</span> : null}
      <div {...part('wrap')}>
        {parts.map((segment, index) => {
          const { min: lower, max: upper } = boundsOf(segment, format);
          return (
            <Fragment key={segment}>
              {index > 0 && segment !== 'period' ? (
                <span {...part('separator')} aria-hidden="true">
                  :
                </span>
              ) : null}
              <span
                {...part('segment')}
                data-fkc-part={segment}
                data-fkc-empty={segments[segment] === '' ? '' : undefined}
                role="spinbutton"
                tabIndex={disabled ? -1 : 0}
                aria-label={labelFor(segment)}
                aria-valuemin={lower}
                aria-valuemax={upper}
                aria-valuenow={nowFor(segment)}
                aria-valuetext={segment === 'period' ? displayFor(segment) : undefined}
                aria-disabled={disabled || undefined}
                aria-readonly={readOnly ? 'true' : undefined}
                aria-invalid={invalid || undefined}
                aria-required={required || undefined}
                onKeyDown={(event) => handleKeyDown(segment, event)}
              >
                {displayFor(segment)}
              </span>
            </Fragment>
          );
        })}
        <span {...part('actions')}>
          {clearable && !readOnly && anyContent ? (
            <button
              type="button"
              {...part('clear')}
              aria-label={textOf('clear')}
              disabled={disabled}
              onClick={clear}
            >
              <span aria-hidden="true">
                <Icon name="x" size="sm" />
              </span>
            </button>
          ) : null}
          {toggle}
        </span>
      </div>
      {hint ? (
        <span {...part('hint')} id={hintId}>
          {hint}
        </span>
      ) : null}
      {message ? (
        <span {...part('error')} id={errorId}>
          {message}
        </span>
      ) : null}
      {name ? <input type="hidden" name={name} value={assembled ?? ''} readOnly disabled={disabled} /> : null}
    </div>,
    tooltip
  );
});

TimePicker.displayName = 'TimePicker';
