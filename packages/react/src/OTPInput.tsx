'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type HTMLAttributes,
  type KeyboardEvent
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { colorStyle, useContrastWarning } from './color-props';
import { FieldMessages, RequiredMark, useFieldMeta } from './field-meta';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type OTPInputType = 'numeric' | 'alphanumeric';
export type OTPInputSize = 'sm' | 'md' | 'lg';
export type OTPInputPart = 'label' | 'boxes' | 'box' | 'error';
type OTPInputPartsProps = PartsProps<OTPInputPart>;

export interface OTPInputTexts {
  /** Accessible name of each box; supports `{index}` and `{length}`. */
  digit?: string;
  /** Accessible name of the group when no `label` is given. */
  group?: string;
}

/**
 * A group of boxes in a root `<div>`. `className`, `style` and every other DOM prop land on the
 * root; `id`, `name`, `autoComplete`, `inputMode` and the `aria-*` attributes passed by FormField
 * stay on that root (with `name` also carrying the joined value on a hidden input).
 */
export interface OTPInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    OTPInputPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Number of single-character boxes (default 6). */
  length?: number;
  /** Controlled value: the joined code. */
  value?: string;
  /** Initial value when the field is uncontrolled. */
  defaultValue?: string;
  /** Receives the joined value whenever a box changes. */
  onChange?: (value: string) => void;
  /** Runs once when every box is filled. */
  onComplete?: (value: string) => void;
  /** Allowed characters: digits only or letters and digits (default numeric). */
  type?: OTPInputType;
  /** Shows dots instead of the characters (default false). */
  mask?: boolean;
  /** Visible group label and accessible name. */
  label?: string;
  /** Marks the group invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Help text linked to the boxes with `aria-describedby`. */
  hint?: string;
  /** Marks the group as required (`aria-required`) and shows the shared required marker. */
  required?: boolean;
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** Disables every box. */
  disabled?: boolean;
  /** Name of the hidden input that carries the joined value. */
  name?: string;
  /** Focuses the first box on mount. */
  autoFocus?: boolean;
  /** Box size token (default md). */
  size?: OTPInputSize;
  /** Accessible text overrides. */
  texts?: OTPInputTexts;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS: Required<OTPInputTexts> = messagesFor('otpInput');

export const OTPInput = forwardRef<HTMLDivElement, OTPInputProps>(function OTPInput(
  inputProps,
  ref
) {
  const props = useDefaults('OTPInput', inputProps);
  const part = useParts<OTPInputPart>('otpinput', props);
  const {
    length = 6,
    value,
    defaultValue = '',
    onChange,
    onComplete,
    type = 'numeric',
    mask = false,
    label,
    error,
    errorMessage,
    hint,
    required,
    fullWidth = false,
    disabled = false,
    name,
    autoFocus = false,
    size = 'md',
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
  const rootRef = useRef<HTMLDivElement | null>(null);
  useContrastWarning('OTPInput', rootRef, color, background);
  const boxesRef = useRef<Array<HTMLInputElement | null>>([]);
  const composingRef = useRef(false);
  const wasCompleteRef = useRef(false);
  const isControlled = value !== undefined;

  const sanitize = (raw: string) => {
    const allowed = type === 'numeric' ? /[0-9]/ : /[0-9A-Za-z]/;
    return Array.from(raw)
      .filter((char) => allowed.test(char))
      .join('');
  };

  const toChars = useCallback(
    (raw?: string) => {
      const next: string[] = Array.from({ length }, () => '');
      let index = 0;
      for (const char of Array.from(sanitize(raw ?? ''))) {
        if (index >= length) break;
        next[index] = char;
        index += 1;
      }
      return next;
    },
    // sanitize follows the allowed characters of `type`
    [length, type]
  );

  const [innerChars, setInnerChars] = useState<string[]>(() => toChars(defaultValue));

  const chars = isControlled
    ? toChars(value)
    : Array.from({ length }, (_, index) => innerChars[index] ?? '');
  const joined = chars.join('');
  const complete = length > 0 && chars.every((char) => char !== '');

  // A code that is already complete at mount (a defaultValue) is not "just completed": only a change calls onComplete.
  const mountedRef = useRef(false);
  useEffect(() => {
    if (mountedRef.current && complete && !wasCompleteRef.current) onComplete?.(joined);
    mountedRef.current = true;
    wasCompleteRef.current = complete;
  }, [complete, joined, onComplete]);

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const textOf = (key: keyof OTPInputTexts) =>
    texts?.[key] ?? ctxTexts?.[`otpInput.${key}`] ?? DEFAULT_TEXTS[key];

  const digitText = (index: number) =>
    textOf('digit')
      .replace(/\{index\}/g, String(index + 1))
      .replace(/\{length\}/g, String(length));

  const focusBox = (index: number) => {
    if (length <= 0) return;
    const target = boxesRef.current[Math.min(Math.max(index, 0), length - 1)];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const isRtl = () => {
    const node = rootRef.current;
    if (!node) return false;
    const scoped = node.closest('[dir]');
    const dir =
      scoped?.getAttribute('dir') ?? node.ownerDocument.documentElement.getAttribute('dir');
    return dir?.toLowerCase() === 'rtl';
  };

  const commit = (next: string[]) => {
    if (!isControlled) setInnerChars(next);
    onChange?.(next.join(''));
  };

  const handleChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (raw === '') {
      if (chars[index] === '') return;
      const next = [...chars];
      next[index] = '';
      commit(next);
      return;
    }
    const incoming = sanitize(raw);
    if (!incoming) return;
    const next = [...chars];
    let cursor = index;
    for (const char of Array.from(incoming)) {
      if (cursor >= length) break;
      next[cursor] = char;
      cursor += 1;
    }
    commit(next);
    if (!composingRef.current) focusBox(cursor < length ? cursor : length - 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      if (event.currentTarget.value === '' && index > 0) {
        event.preventDefault();
        const next = [...chars];
        next[index - 1] = '';
        commit(next);
        focusBox(index - 1);
      }
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const forward = event.key === 'ArrowRight';
      const step = isRtl() ? (forward ? -1 : 1) : forward ? 1 : -1;
      focusBox(index + step);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      focusBox(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      focusBox(length - 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const incoming = sanitize(event.clipboardData.getData('text'));
    if (!incoming) return;
    const next = [...chars];
    let cursor = index;
    for (const char of Array.from(incoming)) {
      if (cursor >= length) break;
      next[cursor] = char;
      cursor += 1;
    }
    commit(next);
    focusBox(cursor < length ? cursor : length - 1);
  };

  const meta = useFieldMeta({ hint, error, errorMessage });
  const invalid = meta.invalid;
  const root = part('root', { style: colorStyle('otpinput', color, background) });

  return withTooltip(
    <div
      {...rest}
      {...root}
      ref={setRootRef}
      role="group"
      aria-label={label ?? textOf('group')}
      aria-required={required || undefined}
      aria-disabled={disabled || undefined}
      aria-describedby={meta.describedBy}
      data-fkc-size={size}
      data-fkc-full={fullWidth ? '' : undefined}
      data-fkc-invalid={invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
    >
      {label ? (
        <span {...part('label')}>
          {label}
          {required ? (
            <RequiredMark />
          ) : null}
        </span>
      ) : null}
      <div {...part('boxes')}>
        {chars.map((char, index) => (
          <input
            key={index}
            required={required}
            ref={(node) => {
              boxesRef.current[index] = node;
            }}
            {...part('box')}
            type={mask ? 'password' : 'text'}
            inputMode={type === 'numeric' ? 'numeric' : 'text'}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={char}
            disabled={disabled}
            autoFocus={autoFocus && index === 0}
            aria-label={digitText(index)}
            aria-invalid={invalid || undefined}
            aria-describedby={meta.describedBy}
            onChange={(event) => handleChange(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
            }}
          />
        ))}
      </div>
      <FieldMessages meta={meta} hint={hint} />
      {name ? <input type="hidden" name={name} value={joined} readOnly disabled={disabled} /> : null}
    </div>,
    tooltip
  );
});

OTPInput.displayName = 'OTPInput';
