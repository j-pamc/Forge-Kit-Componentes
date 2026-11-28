'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { messagesFor } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type NumberInputSize = 'sm' | 'md' | 'lg';
export type NumberInputPart =
  | 'label'
  | 'control'
  | 'field'
  | 'increment'
  | 'decrement'
  | 'hint'
  | 'error';
type NumberInputPartsProps = PartsProps<NumberInputPart>;

/** Native control attributes that stay on the `<input>`; every other DOM prop goes to the root. */
const CONTROL_PROPS = new Set([
  'autoCapitalize',
  'autoComplete',
  'autoCorrect',
  'dirName',
  'enterKeyHint',
  'form',
  'inputMode',
  'list',
  'maxLength',
  'minLength',
  'pattern',
  'spellCheck'
]);

function splitRest(rest: Record<string, unknown>) {
  const control: Record<string, unknown> = {};
  const root: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (CONTROL_PROPS.has(key) || key.startsWith('aria-')) control[key] = value;
    else root[key] = value;
  }
  return { control, root };
}

export interface NumberInputTexts {
  /** Accessible name of the increment button. */
  increment?: string;
  /** Accessible name of the decrement button. */
  decrement?: string;
}

/**
 * A numeric field with spin buttons. `className` and `style` apply to the root; native control
 * attributes (`id`, `name`, `autoComplete`, `inputMode`, `pattern`, `minLength`, `list`, `form`,
 * …) and every `aria-*` stay on the `<input>`. All other DOM props land on the root.
 */
export interface NumberInputProps
  extends Omit<
      HTMLAttributes<HTMLInputElement>,
      'onChange' | 'value' | 'defaultValue' | 'size'
    >,
    NumberInputPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Controlled numeric value. */
  value?: number | null;
  /** Initial value when the component is uncontrolled. */
  defaultValue?: number | null;
  /** Receives the number or null, never a string. */
  onChange?: (value: number | null) => void;
  /** Minimum accepted value. */
  min?: number;
  /** Maximum accepted value. */
  max?: number;
  /** Amount added or removed by the buttons and arrow keys (default 1). */
  step?: number;
  /** Maximum number of fraction digits kept after rounding. */
  precision?: number;
  /** Visible field label. */
  label?: string;
  /** Help text shown below the field. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Disables the field and the buttons. */
  disabled?: boolean;
  /** Prevents typing and stepping without disabling the field. */
  readOnly?: boolean;
  /** Marks the field as required. */
  required?: boolean;
  /** Form field name. */
  name?: string;
  /** Autocomplete hint forwarded to the native control. */
  autoComplete?: string;
  /** Locale used for parsing and formatting (defaults to the provider locale). */
  locale?: string;
  /** Intl.NumberFormat options for the displayed value, such as currency. */
  format?: Intl.NumberFormatOptions;
  /** Shows the increment and decrement buttons (default true). */
  showButtons?: boolean;
  /** Control height token. */
  size?: NumberInputSize;
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** Overrides for the button accessible names. */
  texts?: NumberInputTexts;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('numberInput');

const roundTo = (value: number, precision?: number): number => {
  if (precision == null) return value;
  const factor = 10 ** precision;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

const clampTo = (value: number, precision?: number, min?: number, max?: number): number => {
  let next = roundTo(value, precision);
  if (min != null && next < min) next = min;
  if (max != null && next > max) next = max;
  return roundTo(next, precision);
};

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  inputProps,
  ref
) {
  const props = useDefaults('NumberInput', inputProps);
  const part = useParts<NumberInputPart>('number-input', props);
  const {
    value,
    defaultValue,
    onChange,
    min,
    max,
    step = 1,
    precision,
    label,
    hint,
    error,
    errorMessage,
    disabled = false,
    readOnly = false,
    required,
    name,
    locale,
    format,
    showButtons = true,
    size = 'md',
    fullWidth = false,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    id,
    onBlur,
    onKeyDown,
    ...rest
  } = props;
  const { control: controlRest, root: rootRest } = splitRest(
    rest as Record<string, unknown>
  );
  const { texts: ctxTexts, locale: ctxLocale } = useForgeKC();
  const reactId = useId();
  const fieldId = `${reactId}-field`;
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLInputElement | null>(null);
  const stepRef = useRef<(steps: number) => void>(() => {});
  useContrastWarning('NumberInput', rootRef, color, background);

  const isControlled = value !== undefined;
  const [inner, setInner] = useState<number | null>(defaultValue ?? null);
  const current: number | null = isControlled ? value ?? null : inner;
  const [draft, setDraft] = useState<string | null>(null);
  const [parseError, setParseError] = useState(false);

  const localeTag = locale ?? ctxLocale ?? 'en';

  const numberFormat = useMemo(() => {
    const options: Intl.NumberFormatOptions = { ...format };
    if (precision != null && options.maximumFractionDigits == null) {
      options.maximumFractionDigits = precision;
    }
    return new Intl.NumberFormat(localeTag, options);
  }, [localeTag, precision, format]);

  const separators = useMemo(() => {
    const parts = new Intl.NumberFormat(localeTag).formatToParts(-12345.6);
    return {
      decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
      group: parts.find((part) => part.type === 'group')?.value ?? ',',
      minus: parts.find((part) => part.type === 'minusSign')?.value ?? '-'
    };
  }, [localeTag]);

  const incrementText =
    texts?.increment ?? ctxTexts?.['numberInput.increment'] ?? DEFAULT_TEXTS.increment;
  const decrementText =
    texts?.decrement ?? ctxTexts?.['numberInput.decrement'] ?? DEFAULT_TEXTS.decrement;

  const messageText = errorMessage || (typeof error === 'string' ? error : undefined);
  const shownError = messageText;
  const invalid = error === true || Boolean(messageText) || parseError;

  const formatValue = (next: number | null): string =>
    next == null || !Number.isFinite(next) ? '' : numberFormat.format(next);

  const displayValue = draft ?? formatValue(current);

  const commit = (next: number | null) => {
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const parseText = (raw: string): { value: number | null; valid: boolean } => {
    const text = raw.trim();
    if (!text) return { value: null, valid: true };

    // Currency symbols, units and the like around the number are decoration: keep only digits, the separators and the signs.
    const keep = new Set(['+', '-', '−', separators.decimal, separators.group, separators.minus, '.', ',']);
    let normalized = Array.from(text.replace(/\s/g, ''))
      .filter((char) => /\d/.test(char) || keep.has(char))
      .join('');
    // Words are not decoration: "12abc" stays invalid; only symbols such as $ or € are ignored.
    if (/\p{L}/u.test(text) || !/\d/.test(normalized)) return { value: null, valid: false };
    const hasDecimal = normalized.includes(separators.decimal);

    if (!hasDecimal && normalized.includes(separators.group)) {
      const parts = normalized.split(separators.group);
      const tail = parts[1];
      // A single separator with one or two digits is a decimal typed in another locale.
      if (parts.length === 2 && tail !== undefined && tail.length !== 3) {
        normalized = parts.join('.');
      } else {
        normalized = parts.join('');
      }
    } else {
      normalized = normalized.split(separators.group).join('');
    }

    if (separators.decimal !== '.') {
      normalized = normalized.split(separators.decimal).join('.');
    }
    normalized = normalized.replace(/\u2212/g, '-');
    if (separators.minus !== '-') normalized = normalized.split(separators.minus).join('-');
    if (normalized.startsWith('+')) normalized = normalized.slice(1);

    if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) {
      return { value: null, valid: false };
    }

    const parsed = Number(normalized);
    return Number.isFinite(parsed)
      ? { value: parsed, valid: true }
      : { value: null, valid: false };
  };

  const setNextValue = (next: number) => {
    setParseError(false);
    setDraft(null);
    commit(clampTo(next, precision, min, max));
  };

  const stepBy = (steps: number) => {
    if (disabled || readOnly) return;
    const base = current ?? 0;
    setNextValue(base + steps * step);
  };
  stepRef.current = stepBy;

  // Native listener so preventDefault works (React's wheel listener is passive), focused field only.
  useEffect(() => {
    const node = rootRef.current;
    if (!node || disabled || readOnly) return;
    let last = 0;
    const onWheel = (event: WheelEvent) => {
      if (document.activeElement !== fieldRef.current || event.deltaY === 0) return;
      event.preventDefault(); // the page must not scroll while the field steps its value
      const now = Date.now();
      if (now - last < 120) return; // throttle rapid trackpad scrolls
      last = now;
      stepRef.current(event.deltaY < 0 ? 1 : -1);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [disabled, readOnly]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setParseError(false);
    setDraft(event.target.value);
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);
    if (draft === null) return;

    const parsed = parseText(draft);

    if (!parsed.valid) {
      setParseError(true);
      commit(null);
      return;
    }

    setDraft(null);
    setParseError(false);
    commit(parsed.value == null ? null : clampTo(parsed.value, precision, min, max));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled || readOnly) return;

    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        stepBy(1);
        break;
      case 'ArrowDown':
        event.preventDefault();
        stepBy(-1);
        break;
      case 'PageUp':
        event.preventDefault();
        stepBy(10);
        break;
      case 'PageDown':
        event.preventDefault();
        stepBy(-10);
        break;
      case 'Home':
        if (min != null) {
          event.preventDefault();
          setNextValue(min);
        }
        break;
      case 'End':
        if (max != null) {
          event.preventDefault();
          setNextValue(max);
        }
        break;
      default:
        break;
    }
  };

  const describedBy =
    [hint ? hintId : null, shownError ? errorId : null].filter(Boolean).join(' ') || undefined;

  const rootPart = part('root', {
    style: colorStyle('number-input', color, background)
  });
  const labelPart = part('label');
  const controlPart = part('control');
  const fieldPart = part('field');
  const incrementPart = part('increment');
  const decrementPart = part('decrement');
  const hintPart = part('hint');
  const errorPart = part('error');
  const valuenow = current != null && Number.isFinite(current) ? current : undefined;
  const setFieldRef = (node: HTMLInputElement | null) => {
    fieldRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <div
      {...(rootRest as HTMLAttributes<HTMLDivElement>)}
      ref={rootRef}
      className={rootPart.className}
      style={rootPart.style}
      data-fkc-size={size}
      data-fkc-full={fullWidth ? '' : undefined}
      data-fkc-invalid={invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-readonly={readOnly ? '' : undefined}
    >
      {label ? (
        <label className={labelPart.className} style={labelPart.style} htmlFor={id ?? fieldId}>
          {label}
        </label>
      ) : null}
      <div className={controlPart.className} style={controlPart.style}>
        <input
          {...(controlRest as InputHTMLAttributes<HTMLInputElement>)}
          ref={setFieldRef}
          id={id ?? fieldId}
          name={name}
          className={fieldPart.className}
          style={fieldPart.style}
          type="text"
          inputMode="decimal"
          role="spinbutton"
          value={displayValue}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          aria-valuenow={valuenow}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuetext={valuenow == null ? undefined : numberFormat.format(valuenow)}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          onChange={handleChange}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
        {showButtons ? (
          <>
            <button
              type="button"
              className={decrementPart.className}
              style={decrementPart.style}
              aria-label={decrementText}
              tabIndex={-1}
              disabled={disabled || readOnly}
              onClick={() => stepBy(-1)}
            >
              <span aria-hidden="true">
                <Icon name="minus" size="sm" />
              </span>
            </button>
            <button
              type="button"
              className={incrementPart.className}
              style={incrementPart.style}
              aria-label={incrementText}
              tabIndex={-1}
              disabled={disabled || readOnly}
              onClick={() => stepBy(1)}
            >
              <span aria-hidden="true">
                <Icon name="plus" size="sm" />
              </span>
            </button>
          </>
        ) : null}
      </div>
      {hint ? (
        <span className={hintPart.className} style={hintPart.style} id={hintId}>
          {hint}
        </span>
      ) : null}
      {shownError ? (
        <span className={errorPart.className} style={errorPart.style} id={errorId}>
          {shownError}
        </span>
      ) : null}
    </div>
  );
});

NumberInput.displayName = 'NumberInput';
