'use client';

import {
  forwardRef,
  useCallback,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type Key,
  type ReactNode
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { FieldMessages, useFieldMeta } from './field-meta';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type RatingSize = 'sm' | 'md' | 'lg';
export type RatingPart = 'item' | 'input' | 'star' | 'star-half' | 'field';
type RatingPartsProps = PartsProps<RatingPart>;

export interface RatingProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>,
    RatingPartsProps {
  /** Controlled rating from 0 to max. */
  value?: number;
  /** Initial rating when the component is uncontrolled. */
  defaultValue?: number;
  /** Receives the selected value, never the event. */
  onChange?: (value: number) => void;
  /** Number of stars rendered in the group. */
  max?: number;
  /** Allows half-star values (one radio per half step). */
  allowHalf?: boolean;
  /** Custom icon by core name or a node rendered in place of the star. */
  icon?: ReactNode | string;
  /** Shows a single read-only image instead of the radio group. */
  readOnly?: boolean;
  /** Disables every control and marks the root as disabled. */
  disabled?: boolean;
  /** Accessible name of the rating group. */
  label?: string;
  /** Form field name carried by the hidden input. */
  name?: string;
  /** Star size token. */
  size?: RatingSize;
  /** Keeps the current value from being cleared when it is clicked again. */
  required?: boolean;
  /** Overrides for the announced value text. */
  texts?: { value?: string };
  /** Help text rendered after the control and linked with `aria-describedby`. */
  hint?: string;
  /** Marks the rating invalid; a string is also used as the visible error message. */
  error?: boolean | string;
  /** Visible error message; marks the rating invalid when not empty. */
  errorMessage?: string;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('rating');

const STAR_PATH =
  'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9z';

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const formatValue = (template: string, value: number, max: number) =>
  template.replace(/\{value\}/g, String(value)).replace(/\{max\}/g, String(max));

export const Rating = forwardRef<HTMLDivElement, RatingProps>(function Rating(inputProps, ref) {
  const props = useDefaults('Rating', inputProps);
  const part = useParts<RatingPart>('rating', props);
  const {
    value,
    defaultValue,
    onChange,
    max = 5,
    allowHalf = false,
    icon,
    readOnly = false,
    disabled = false,
    label,
    name,
    size = 'md',
    required = false,
    texts,
    hint,
    error,
    errorMessage,
    'aria-label': ariaLabel,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    color: _color,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const reactId = useId();
  const isControlled = value !== undefined;
  const [inner, setInner] = useState(() => defaultValue ?? 0);
  const safeMax = Math.max(1, Math.floor(max));
  const step = allowHalf ? 0.5 : 1;
  const optionCount = safeMax / step;
  const raw = isControlled ? value : inner;
  const current = clamp(
    Number.isFinite(raw as number) ? Math.round((raw as number) / step) * step : 0,
    0,
    safeMax
  );
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const meta = useFieldMeta({ hint, error, errorMessage });
  const describedBy =
    [rest['aria-describedby'], meta.describedBy].filter(Boolean).join(' ') || undefined;

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    texts?.[key] ?? ctxTexts?.[`rating.${key}`] ?? DEFAULT_TEXTS[key];

  const valueText = (number: number) => formatValue(textOf('value'), number, safeMax);

  const commit = (next: number) => {
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const focusAt = (index: number) => {
    inputRefs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (disabled) return;
    let next: number | null = null;

    // Left and Right follow the reading direction: in right-to-left ArrowRight goes to the previous star.
    const rtl =
      ((event.currentTarget.closest('[dir]') as HTMLElement | null)?.dir ?? document.documentElement.dir) === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';

    switch (event.key) {
      case forward:
      case 'ArrowDown':
        next = (index + 1) % optionCount;
        break;
      case backward:
      case 'ArrowUp':
        next = (index - 1 + optionCount) % optionCount;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = optionCount - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    commit((next + 1) * step);
    focusAt(next);
  };

  const handleClick = (index: number) => {
    if (!required && current === (index + 1) * step) commit(0);
  };

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const glyph = (filled: boolean) => {
    if (typeof icon === 'string') return <Icon name={icon} size="sm" />;
    if (icon !== undefined) return icon;
    return (
      <svg
        viewBox="0 0 24 24"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        <path d={STAR_PATH} />
      </svg>
    );
  };

  const renderStar = (index: number, key?: Key) => {
    const amount = current - index;
    const filled = amount >= 1;
    const half = allowHalf && amount > 0 && Math.floor(amount) === 0;
    return (
      <span
        key={key}
        {...part('star')}
        data-fkc-filled={filled ? 'true' : undefined}
        data-fkc-half={half ? '' : undefined}
        aria-hidden="true"
      >
        {glyph(filled)}
        {half ? (
          <span {...part('star-half')} aria-hidden="true">
            {glyph(true)}
          </span>
        ) : null}
      </span>
    );
  };

  const field = name ? (
    <input {...part('field')} type="hidden" name={name} value={current} disabled={disabled} />
  ) : null;

  const root = part('root', { style: colorStyle('rating', props.color, undefined) });
  const item = part('item');
  const input = part('input');
  const common = {
    ref: setRootRef,
    ...rest,
    className: root.className,
    style: root.style,
    'data-fkc-size': size,
    'data-fkc-readonly': readOnly ? '' : undefined,
    'data-fkc-disabled': disabled ? '' : undefined,
    'aria-invalid': meta.invalid ? true : undefined,
    'aria-describedby': describedBy
  };

  if (readOnly || disabled) {
    return withTooltip(
      <div
        {...common}
        role="img"
        aria-label={label ? `${label}: ${valueText(current)}` : valueText(current)}
      >
        {Array.from({ length: safeMax }, (_item, index) => renderStar(index, index))}
        {field}
        <FieldMessages meta={meta} hint={hint} />
      </div>,
      tooltip
    );
  }

  return withTooltip(
    <div {...common} role="radiogroup" aria-label={label ?? ariaLabel}>
      {Array.from({ length: optionCount }, (_item, index) => {
        const number = (index + 1) * step;
        return (
          <label key={number} {...item}>
            <input
              ref={(node) => {
                inputRefs.current[index] = node;
              }}
              {...input}
              type="radio"
              name={`${reactId}-rating`}
              value={number}
              checked={current === number}
              disabled={disabled}
              required={required}
              tabIndex={current === number || (current === 0 && index === 0) ? 0 : -1}
              aria-label={valueText(number)}
              onChange={() => commit(number)}
              onClick={() => handleClick(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            />
            {renderStar(index)}
          </label>
        );
      })}
      {field}
      <FieldMessages meta={meta} hint={hint} />
    </div>,
    tooltip
  );
});

Rating.displayName = 'Rating';
