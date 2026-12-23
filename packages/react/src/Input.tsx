'use client';

import {
  forwardRef,
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CompositionEvent,
  type FocusEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { RequiredMark } from './field-meta';
import { defaultMessages, messagesFor } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { applyMask, extractMaskRaw } from './Input/mask';

export type InputType = 'text' | 'email' | 'url' | 'tel' | 'password' | 'search' | 'number';
export type InputSize = 'sm' | 'md' | 'lg';
export type InputPart =
  | 'label-row'
  | 'label'
  | 'wrap'
  | 'addon'
  | 'prefix'
  | 'content'
  | 'field'
  | 'suffix'
  | 'count'
  | 'clear'
  | 'toggle'
  | 'feedback'
  | 'meter'
  | 'segment'
  | 'strength'
  | 'hint'
  | 'error'
  | 'hidden';
type InputPartsProps = PartsProps<InputPart>;

/** Native `<input>` attributes that stay on the control; every other DOM prop goes to the root. */
const CONTROL_PROPS = new Set([
  'accept',
  'alt',
  'autoCapitalize',
  'autoComplete',
  'autoCorrect',
  'capture',
  'checked',
  'dirName',
  'enterKeyHint',
  'form',
  'formAction',
  'formEncType',
  'formMethod',
  'formNoValidate',
  'formTarget',
  'height',
  'inputMode',
  'list',
  'max',
  'min',
  'minLength',
  'multiple',
  'pattern',
  'spellCheck',
  'src',
  'step',
  'width'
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
export type ValidateResult = string | undefined;
export type ValidateFn = (value: string) => ValidateResult | Promise<ValidateResult>;
export type PasswordStrength = 0 | 1 | 2 | 3 | 4;
/** `true` uses the local scorer; a function may supply its own 0–4 score for the current value. */
export type InputStrength = boolean | ((value: string) => PasswordStrength);

export interface InputTexts {
  clear?: string;
  showPassword?: string;
  hidePassword?: string;
  count?: string;
  /** Five labels from 'Very weak' to 'Strong' (the `passwordInput.strength*` registry keys). */
  strength?: string[];
}

/**
 * A single-line field. Set `mask` to format the value as it is typed, or
 * `multiline` to render a `<textarea>` inside the same frame. `className` and
 * `style` are applied to the root element; native control attributes (`id`,
 * `name`, `autoComplete`, `inputMode`, `pattern`, `min`, `max`, `step`,
 * `minLength`, `list`, `form`, `spellCheck`, …) and every `aria-*` are forwarded
 * to the control. All other DOM props (`data-*`, event handlers, …) land on the
 * root. `onChange` receives the value, not the event, and the ref points at the
 * native control.
 */
export interface InputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    | 'onChange'
    | 'value'
    | 'defaultValue'
    | 'size'
    | 'type'
    | 'prefix'
    | 'children'
  >,
    InputPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  type?: InputType;
  value?: string;
  defaultValue?: string;
  /** Receives the value, not the event; in mask mode it also receives the raw characters. */
  onChange?: (value: string, raw?: string) => void;
  label?: ReactNode;
  hint?: ReactNode;
  /** Marks the field invalid; a string is also used as the message. */
  error?: boolean | string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  name?: string;
  placeholder?: string;
  autoComplete?: string;
  maxLength?: number;
  clearable?: boolean;
  showCount?: boolean;
  validate?: ValidateFn;
  validateOn?: 'blur' | 'change' | 'submit';
  /** Control height token. */
  size?: InputSize;
  /** Keep the label inside the field as a placeholder and float it on focus or value. */
  floatLabel?: boolean;
  /** Attached segment before the wrap (e.g. `https://`), separate from the inside `prefix`. */
  addonBefore?: ReactNode;
  /** Attached segment after the wrap (e.g. `.com` or a unit), separate from `suffix`. */
  addonAfter?: ReactNode;
  /** Password meter: `true` for the local scorer, or a function returning a 0–4 score. */
  strength?: InputStrength;
  /** Minimum score (0–4) accepted before a password field becomes invalid. */
  minStrength?: PasswordStrength;
  /** Content before the text (icon or text), inside the field. */
  prefix?: ReactNode;
  /** Content after the text, inside the field. */
  suffix?: ReactNode;
  texts?: InputTexts;
  /** Format pattern: `9` digit, `a` letter, `*` letter or digit, every other character literal. */
  mask?: string;
  /** Submit the raw characters from a hidden input instead of the masked text (default false). */
  unmask?: boolean;
  /** Render a `<textarea>` inside the same frame (default false). */
  multiline?: boolean;
  /** Textarea rows when `multiline` (default 3). */
  rows?: number;
  /** Native textarea columns, forwarded in multiline mode. */
  cols?: number;
  /** Native textarea wrapping, forwarded in multiline mode. */
  wrap?: string;
  /** Grow the textarea with its content, up to `maxRows` (default false). */
  autoResize?: boolean;
  /** Largest height in rows when the textarea grows (default 12). */
  maxRows?: number;
  /** Allow the user to resize the textarea (default false). */
  resize?: boolean;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('input');
const STRENGTH_KEYS = [
  'passwordInput.strengthVeryWeak',
  'passwordInput.strengthWeak',
  'passwordInput.strengthFair',
  'passwordInput.strengthGood',
  'passwordInput.strengthStrong'
] as const;
const DEFAULT_STRENGTH_LABELS = STRENGTH_KEYS.map((key) => defaultMessages[key]);

const DEBOUNCE_MS = 300;

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  'passw0rd',
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '123123',
  '111111',
  '000000',
  'qwerty',
  'qwerty123',
  'abc123',
  'letmein',
  'welcome',
  'admin',
  'admin123',
  'login',
  'monkey',
  'dragon',
  'football',
  'baseball',
  'iloveyou',
  'sunshine',
  'princess'
]);

/**
 * Pure local score from 0 (empty or very common) to 4 (long, mixed classes).
 * No network and no dependency.
 */
export function passwordStrength(value: string): PasswordStrength {
  if (value.length === 0) return 0;
  if (COMMON_PASSWORDS.has(value.toLowerCase())) return 0;

  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;

  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((pattern) =>
    pattern.test(value)
  ).length;
  if (classes >= 2) score += 1;
  if (classes >= 3) score += 1;

  return Math.min(4, score) as PasswordStrength;
}

const hasContent = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(inputProps, ref) {
  const props = useDefaults('Input', inputProps);
  const part = useParts<InputPart>('input', props);
  const {
    type = 'text',
    id,
    value,
    defaultValue = '',
    onChange,
    label,
    hint,
    error,
    required,
    disabled,
    readOnly,
    name,
    placeholder,
    autoComplete,
    maxLength,
    clearable = false,
    showCount = false,
    validate,
    validateOn = 'blur',
    size = 'md',
    floatLabel = false,
    addonBefore,
    addonAfter,
    strength = false,
    minStrength = 0,
    prefix,
    suffix,
    texts,
    color,
    background,
    mask,
    unmask = false,
    multiline = false,
    rows = 3,
    cols,
    wrap,
    autoResize = false,
    maxRows = 12,
    resize = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    fullWidth = false,
    onFocus,
    onBlur,
    onKeyDown,
    onCompositionStart,
    onCompositionEnd,
    ...rest
  } = props;
  const { control: controlRest, root: rootRest } = splitRest(
    rest as Record<string, unknown>
  );
  const { texts: ctxTexts } = useForgeKC();
  const reactId = useId();
  const fieldId = `${reactId}-field`;
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;
  const inputId = id ?? fieldId;

  const maskValue = mask ?? '';
  const isMasked = maskValue.length > 0;
  const useTextarea = multiline && !isMasked;

  const isControlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const [innerRaw, setInnerRaw] = useState(() =>
    isMasked ? extractMaskRaw(defaultValue, maskValue) : ''
  );
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);

  const raw = isMasked
    ? extractMaskRaw(isControlled ? (value ?? '') : innerRaw, maskValue)
    : '';
  const masked = isMasked ? applyMask(raw, maskValue) : '';
  const current = isMasked
    ? composing && draft !== null
      ? draft
      : masked
    : isControlled
      ? (value ?? '')
      : inner;

  const [valError, setValError] = useState<ValidateResult>(undefined);
  const [revealed, setRevealed] = useState(false);
  const [focused, setFocused] = useState(false);
  const seqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const caretTarget = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  useContrastWarning('Input', rootRef, color, background);

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    texts?.[key] ?? ctxTexts?.[`input.${key}`] ?? DEFAULT_TEXTS[key];

  const strengthEnabled = strength === true || typeof strength === 'function';
  const rawScore = strengthEnabled
    ? typeof strength === 'function'
      ? strength(current)
      : passwordStrength(current)
    : 0;
  const score = (Math.max(0, Math.min(4, Math.floor(Number(rawScore) || 0))) || 0) as PasswordStrength;
  const strengthLabel = strengthEnabled
    ? texts?.strength?.[score] ?? ctxTexts?.[STRENGTH_KEYS[score]] ?? DEFAULT_STRENGTH_LABELS[score]
    : undefined;

  const messageText = typeof error === 'string' ? error : undefined;
  const belowMin = strengthEnabled && minStrength !== 0 && score < minStrength;
  const shownError =
    messageText ??
    (error === true ? undefined : valError) ??
    (belowMin ? strengthLabel : undefined);
  // A FormField around the input passes `aria-invalid` down as a control prop: honour it.
  const fieldInvalid = controlRest['aria-invalid'] === true || controlRest['aria-invalid'] === 'true';
  const invalid =
    error === true ||
    fieldInvalid ||
    Boolean(shownError) ||
    Boolean(
      isMasked &&
        required &&
        !disabled &&
        raw.length < (maskValue.match(/[9a*]/g)?.length ?? 0)
    );

  // Unmounting cancels a pending debounce and drops any validation still in flight (spec: no work after unmount).
  useEffect(
    () => () => {
      seqRef.current++;
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  // The reveal toggle only exists for passwords: leaving that type or disabling hides the value again.
  useEffect(() => {
    if (type !== 'password' || disabled) setRevealed(false);
  }, [type, disabled]);

  // validateOn="submit": run the validator when the surrounding form is submitted.
  useEffect(() => {
    if (!validate || validateOn !== 'submit') return;
    const form = fieldRef.current?.form;
    if (!form) return;
    const handler = (event: Event) => {
      const value = fieldRef.current?.value ?? '';
      const result = validate(value);
      if (result && typeof (result as PromiseLike<ValidateResult>).then === 'function') {
        runValidate(value);
        return;
      }
      const message = result as ValidateResult;
      setValError(message);
      if (message) {
        // Block an invalid submit before React's onSubmit runs.
        event.preventDefault();
        event.stopPropagation();
      }
    };
    form.addEventListener('submit', handler, true);
    return () => form.removeEventListener('submit', handler, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runValidate may be new on every render; validate is what changes the result
  }, [validate, validateOn]);

  // After a formatted value renders, put the caret where the mask logic asked for it.
  useLayoutEffect(() => {
    if (!isMasked || useTextarea) return;
    const field = fieldRef.current as HTMLInputElement | null;
    const target = caretTarget.current;
    if (!field || target === null) return;
    caretTarget.current = null;
    field.setSelectionRange(target, target);
  }, [current, isMasked, useTextarea]);

  const commit = (next: string) => {
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const commitMask = (nextRaw: string, caret?: number) => {
    if (readOnly) return;
    const nextMasked = applyMask(nextRaw, maskValue);
    if (nextRaw === raw) return;
    caretTarget.current = caret ?? nextMasked.length;
    if (!isControlled) setInnerRaw(nextRaw);
    onChange?.(nextMasked, nextRaw);
  };

  const runValidate = (v: string) => {
    if (!validate) return;
    const seq = ++seqRef.current;
    const result = validate(v);
    if (result && typeof (result as PromiseLike<ValidateResult>).then === 'function') {
      void (result as Promise<ValidateResult>).then(
        (res) => {
          if (seq === seqRef.current) setValError(res);
        },
        () => {
          // A rejected async validator must not leave a stale error or an unhandled rejection.
          if (seq === seqRef.current) setValError(undefined);
        }
      );
    } else {
      // Synchronous: applies immediately (no microtask flash)
      setValError(result as ValidateResult);
    }
  };

  const resizeArea = (element: HTMLTextAreaElement) => {
    // In browsers: height = scrollHeight, capped at maxRows (then internal scroll).
    element.style.height = 'auto';
    const line = Number.parseFloat(getComputedStyle(element).lineHeight) || 0;
    const max = maxRows * line || Infinity;
    const wanted = Math.min(element.scrollHeight, max);
    if (wanted > 0) element.style.height = `${wanted}px`;
    element.style.overflowY = element.scrollHeight > max ? 'auto' : 'hidden';
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (isMasked) {
      if (readOnly) return;
      const field = event.target as HTMLInputElement;
      const nextText = field.value;
      if (composing) {
        setDraft(nextText);
        return;
      }
      const rawCount = extractMaskRaw(
        nextText.slice(0, Math.max(0, field.selectionStart ?? nextText.length)),
        maskValue
      ).length;
      const nextRaw = extractMaskRaw(nextText, maskValue);
      commitMask(
        nextRaw,
        applyMask(nextRaw.slice(0, rawCount), maskValue).length
      );
      return;
    }

    const next = event.target.value;
    seqRef.current++; // invalidates in-flight results
    commit(next);
    if (useTextarea && autoResize) resizeArea(event.target as HTMLTextAreaElement);
    if (validate && validateOn === 'change') {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => runValidate(next), DEBOUNCE_MS);
    }
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFocused(true);
    onFocus?.(event as FocusEvent<HTMLInputElement>);
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFocused(false);
    onBlur?.(event as FocusEvent<HTMLInputElement>);
    if (validate && validateOn === 'blur') runValidate(current);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onKeyDown?.(event as KeyboardEvent<HTMLInputElement>);
    if (event.defaultPrevented) return;

    if (isMasked) {
      if (disabled || readOnly || composing) return;
      if (event.key !== 'Backspace') return;

      const field = event.currentTarget as HTMLInputElement;
      const start = field.selectionStart;
      const end = field.selectionEnd;
      if (start == null || end == null || start !== end || start === 0) return;

      const before = extractMaskRaw(current.slice(0, start), maskValue);
      if (before.length === 0) return;

      event.preventDefault();
      const nextRaw = raw.slice(0, before.length - 1) + raw.slice(before.length);
      let caret = applyMask(nextRaw.slice(0, before.length - 1), maskValue).length;
      const maskedLength = applyMask(nextRaw, maskValue).length;
      while (caret < maskedLength && !/[9a*]/.test(maskValue.charAt(caret))) caret += 1;
      commitMask(nextRaw, caret);
      return;
    }

    if (type === 'search' && event.key === 'Escape' && current.length > 0) {
      event.stopPropagation();
      seqRef.current++;
      commit('');
      setValError(undefined); // same as the clear button: a stale error must not outlive the cleared value
    }
  };

  const handleCompositionStart = (
    event: CompositionEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    onCompositionStart?.(event as CompositionEvent<HTMLInputElement>);
    if (!isMasked || readOnly) return;
    setComposing(true);
    setDraft(event.currentTarget.value);
  };

  const handleCompositionEnd = (
    event: CompositionEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    onCompositionEnd?.(event as CompositionEvent<HTMLInputElement>);
    if (!isMasked || readOnly) return;
    setComposing(false);
    setDraft(null);
    commitMask(extractMaskRaw(event.currentTarget.value, maskValue));
  };

  const handleClear = () => {
    seqRef.current++;
    if (isMasked) commitMask('', 0);
    else commit('');
    setValError(undefined);
    fieldRef.current?.focus();
  };

  const setFieldRef = (node: HTMLInputElement | HTMLTextAreaElement | null) => {
    fieldRef.current = node;
    if (typeof ref === 'function') ref(node as HTMLInputElement | null);
    else if (ref) ref.current = node as HTMLInputElement | null;
  };

  const describedBy =
    [
      (controlRest['aria-describedby'] as string | undefined) ?? null,
      hint ? hintId : null,
      shownError ? errorId : null
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  const countText = (() => {
    const template = useTextarea
      ? (texts?.count ?? ctxTexts?.['textarea.count'] ?? DEFAULT_TEXTS.count)
      : textOf('count');
    const max = maxLength != null ? String(maxLength) : '';
    return template
      .replace('{count}', String(current.length))
      .replace('{max}', max)
      .replace(/\/$/, '');
  })();
  const countState =
    maxLength != null && maxLength > 0
      ? current.length >= maxLength
        ? 'danger'
        : current.length >= Math.ceil(maxLength * 0.9)
          ? 'warning'
          : undefined
      : undefined;

  const floated = floatLabel && (focused || current.length > 0);
  const hasLabel = hasContent(label);
  const hasBefore = hasContent(addonBefore);
  const hasAfter = hasContent(addonAfter);

  const rootPart = part('root', { style: colorStyle('input', color, background) });
  const labelRowPart = part('label-row', {
    className: [
      floatLabel ? 'fkc-input__float-label' : null,
      floated ? 'fkc-input__label--float' : null
    ]
      .filter(Boolean)
      .join(' ')
  });
  const labelPart = part('label', {
    className: floated ? 'fkc-input__label--float' : undefined
  });
  const wrapPart = part('wrap');
  const contentPart = part('content');
  const fieldPart = part('field', {
    className: useTextarea
      ? [
          'fkc-input__field--area',
          resize ? null : 'fkc-input__field--no-resize',
          autoResize ? 'fkc-input__field--auto' : null
        ]
          .filter(Boolean)
          .join(' ')
      : undefined
  });
  const countPart = part('count');
  const clearPart = part('clear');
  const togglePart = part('toggle');
  const feedbackPart = part('feedback');
  const meterPart = part('meter');
  const segmentPart = part('segment');
  const strengthPart = part('strength');
  const hintPart = part('hint');
  const errorPart = part('error');
  const hiddenPart = part('hidden');

  // The marker sits next to the label, not inside it: getByLabelText and the accessible name
  // stay exactly the label text, while screen readers still hear the shared "required" text.
  const labelRow = hasLabel ? (
    <span className={labelRowPart.className} style={labelRowPart.style}>
      <label className={labelPart.className} style={labelPart.style} htmlFor={inputId}>
        {label}
      </label>
      {required ? <RequiredMark /> : null}
    </span>
  ) : null;

  const sharedFieldProps = {
    ref: setFieldRef,
    id: inputId,
    name: isMasked && unmask ? undefined : name,
    className: fieldPart.className,
    style: fieldPart.style,
    value: current,
    placeholder: floatLabel ? ' ' : placeholder,
    autoComplete,
    maxLength,
    required,
    disabled,
    readOnly,
    'aria-invalid': invalid ? true : undefined,
    'aria-describedby': describedBy,
    onChange: handleChange,
    onFocus: handleFocus,
    onBlur: handleBlur,
    onKeyDown: handleKeyDown,
    onCompositionStart: handleCompositionStart,
    onCompositionEnd: handleCompositionEnd
  };

  const field = useTextarea ? (
    <textarea
      {...(controlRest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
      {...sharedFieldProps}
      rows={rows}
      cols={cols}
      wrap={wrap}
    />
  ) : (
    <input
      {...(controlRest as InputHTMLAttributes<HTMLInputElement>)}
      {...(type === 'password' && revealed
        ? { spellCheck: false, autoCorrect: 'off', autoCapitalize: 'none' }
        : {})}
      {...sharedFieldProps}
      type={isMasked ? 'text' : type === 'password' && revealed ? 'text' : type}
    />
  );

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
      data-fkc-float={floatLabel ? '' : undefined}
      data-fkc-strength={strengthEnabled ? score : undefined}
      data-fkc-multiline={useTextarea ? '' : undefined}
      data-fkc-mask={isMasked ? maskValue : undefined}
      data-fkc-state={
        useTextarea && maxLength != null && current.length >= maxLength ? 'warning' : undefined
      }
      data-fkc-count={showCount ? String(current.length) : undefined}
    >
      {floatLabel ? null : labelRow}
      <span
        className={wrapPart.className}
        style={wrapPart.style}
        data-fkc-addon-before={hasBefore ? '' : undefined}
        data-fkc-addon-after={hasAfter ? '' : undefined}
      >
        {hasBefore ? (
          <span
            className={
              part('addon', { className: 'fkc-input__addon--before' }).className
            }
            style={part('addon').style}
          >
            {addonBefore}
          </span>
        ) : null}
        {prefix ? (
          <span className={part('prefix').className} style={part('prefix').style}>
            {prefix}
          </span>
        ) : null}
        {floatLabel ? (
          <span className={contentPart.className} style={contentPart.style}>
            {labelRow}
            {field}
          </span>
        ) : (
          field
        )}
        {suffix ? (
          <span className={part('suffix').className} style={part('suffix').style}>
            {suffix}
          </span>
        ) : null}
        {showCount ? (
          <span
            className={countPart.className}
            style={countPart.style}
            data-fkc-count={String(current.length)}
            data-fkc-count-state={countState}
          >
            {countText}
          </span>
        ) : null}
        {clearable && current.length > 0 && !disabled && !readOnly ? (
          <button
            type="button"
            className={clearPart.className}
            style={clearPart.style}
            aria-label={textOf('clear')}
            onClick={handleClear}
          >
            <span aria-hidden="true">
              <Icon name="x" size="sm" />
            </span>
          </button>
        ) : null}
        {type === 'password' && !isMasked ? (
          <button
            type="button"
            className={togglePart.className}
            style={togglePart.style}
            aria-pressed={revealed}
            aria-label={revealed ? textOf('hidePassword') : textOf('showPassword')}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setRevealed((r) => !r)}
          >
            <span aria-hidden="true">
              <Icon name={revealed ? 'eye-off' : 'eye'} size="sm" />
            </span>
          </button>
        ) : null}
        {hasAfter ? (
          <span
            className={part('addon', { className: 'fkc-input__addon--after' }).className}
            style={part('addon').style}
          >
            {addonAfter}
          </span>
        ) : null}
      </span>
      {isMasked && unmask && name ? (
        <input
          className={hiddenPart.className}
          style={hiddenPart.style}
          type="hidden"
          name={name}
          value={raw}
          disabled={disabled}
        />
      ) : null}
      {strengthEnabled ? (
        <span className={feedbackPart.className} style={feedbackPart.style}>
          <span
            className={meterPart.className}
            style={meterPart.style}
            role="meter"
            aria-label={typeof label === 'string' ? `${label} strength` : 'Password strength'}
            aria-valuenow={score}
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuetext={strengthLabel}
          >
            {[0, 1, 2, 3, 4].map((index) => (
              <span
                key={index}
                className={segmentPart.className}
                style={segmentPart.style}
                data-fkc-active={index < score ? '' : undefined}
                aria-hidden="true"
              />
            ))}
          </span>
          <span className={strengthPart.className} style={strengthPart.style} aria-live="polite">
            {strengthLabel}
          </span>
        </span>
      ) : null}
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

Input.displayName = 'Input';
