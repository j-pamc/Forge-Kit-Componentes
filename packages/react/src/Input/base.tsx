'use client';

/**
 * Base input for internal data components (DataTable, FilterBar).
 *
 * The public `<Input />` from the package root composes the mask engine and the
 * multiline/auto-resize feature on top of this frame. Components that only need a
 * plain text/search field import this base directly, so those opt-in modules never
 * enter their bundle.
 */
import {
  forwardRef,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from '../context';
import { Icon } from '../Icon';
import { RequiredMark } from '../field-meta';
import { colorStyle, useContrastWarning } from '../color-props';
import { useDefaults, useParts, type PartsProps } from '../shared/contract';

export type BaseInputPart = 'label' | 'wrap' | 'field' | 'prefix' | 'suffix' | 'clear' | 'hint' | 'error';
type BasePartsProps = PartsProps<BaseInputPart>;

const DEFAULT_TEXTS = messagesFor('input');

const CONTROL_PROPS = new Set([
  'autoCapitalize',
  'autoComplete',
  'autoCorrect',
  'form',
  'inputMode',
  'list',
  'max',
  'maxLength',
  'min',
  'minLength',
  'name',
  'pattern',
  'spellCheck',
  'step'
]);

export interface BaseInputProps
  extends Omit<
      InputHTMLAttributes<HTMLInputElement>,
      'onChange' | 'value' | 'defaultValue' | 'size' | 'prefix' | 'children'
    >,
    BasePartsProps {
  value?: string;
  defaultValue?: string;
  /** Receives the value, not the event. */
  onChange?: (value: string) => void;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: boolean | string;
  errorMessage?: string;
  required?: boolean;
  color?: string;
  background?: string;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  clearable?: boolean;
  texts?: { clear?: string };
}

/** The plain field frame shared by the data components; no mask, no textarea. */
export const InputBase = forwardRef<HTMLInputElement, BaseInputProps>(function InputBase(inputProps, ref) {
  const props = useDefaults('Input', inputProps);
  const part = useParts<BaseInputPart>('input', props as PartsProps<BaseInputPart>);
  const {
    value,
    defaultValue = '',
    onChange,
    label,
    hint,
    error,
    errorMessage,
    required,
    disabled,
    readOnly,
    type = 'text',
    placeholder,
    color,
    background,
    fullWidth = false,
    size = 'md',
    prefix,
    suffix,
    clearable = false,
    texts,
    id,
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    onKeyDown,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const reactId = useId();
  const inputId = id ?? `${reactId}-field`;
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  useContrastWarning('Input', rootRef, color, background);

  const isControlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const current = isControlled ? (value ?? '') : inner;
  const message = errorMessage ?? (typeof error === 'string' ? error : undefined);
  const invalid = error === true || Boolean(message);

  const commit = (next: string) => {
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => commit(event.target.value);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (type === 'search' && event.key === 'Escape' && current.length > 0) {
      event.stopPropagation();
      commit('');
    }
  };

  const describedBy =
    [rest['aria-describedby'] as string | undefined, hint ? hintId : null, message ? errorId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  // Native control props and every aria-* stay on the field; DOM props land on the root.
  const control: Record<string, unknown> = {};
  const root: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (key.startsWith('aria-') || CONTROL_PROPS.has(key)) control[key] = value;
    else root[key] = value;
  }
  const clearLabel = texts?.clear ?? ctxTexts?.['input.clear'] ?? DEFAULT_TEXTS.clear;
  const rootPart = part('root', { style: colorStyle('input', color, background) });

  return (
    <div
      {...(root as HTMLAttributes<HTMLDivElement>)}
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
        <span className={part('label').className} style={part('label').style}>
          <label htmlFor={inputId}>{label}</label>
          {required ? <RequiredMark /> : null}
        </span>
      ) : null}
      <span className={part('wrap').className} style={part('wrap').style}>
        {prefix ? (
          <span className={part('prefix').className} style={part('prefix').style}>
            {prefix}
          </span>
        ) : null}
        <input
          {...(control as InputHTMLAttributes<HTMLInputElement>)}
          ref={ref}
          id={inputId}
          type={type}
          className={part('field').className}
          style={part('field').style}
          value={current}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
        />
        {suffix ? (
          <span className={part('suffix').className} style={part('suffix').style}>
            {suffix}
          </span>
        ) : null}
        {clearable && current.length > 0 ? (
          <button
            type="button"
            className={part('clear').className}
            style={part('clear').style}
            aria-label={clearLabel}
            onClick={() => commit('')}
          >
            <span aria-hidden="true">
              <Icon name="x" size="sm" />
            </span>
          </button>
        ) : null}
      </span>
      {hint ? (
        <span className={part('hint').className} style={part('hint').style} id={hintId}>
          {hint}
        </span>
      ) : null}
      {message ? (
        <span className={part('error').className} style={part('error').style} id={errorId}>
          {message}
        </span>
      ) : null}
    </div>
  );
});
