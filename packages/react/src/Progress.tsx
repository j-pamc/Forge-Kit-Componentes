'use client';

import { useRef, type HTMLAttributes } from 'react';
import { useForgeKC } from './context';
import { defaultMessages } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type ProgressShape = 'bar' | 'circle' | 'ring' | 'spinner';
export type ProgressSize = 'sm' | 'md' | 'lg';
export type ProgressPart = 'track' | 'fill' | 'value' | 'circle';
type ProgressPartsProps = PartsProps<ProgressPart>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root receives `className`/`style`, each part accepts `classNames.<part>`
 * and `styles.<part>`, and every other DOM prop (`id`, `aria-*`, `data-*`, …) lands on the root.
 */
export interface ProgressProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>,
    ProgressPartsProps {
  /** Current value. */
  value?: number;
  /** Value that means 100%. */
  max?: number;
  /** `bar`, `circle` (`ring`), or `spinner` (indeterminate ring with a status label). */
  shape?: ProgressShape;
  /** Diameter of the `spinner` ring: `sm` → 16, `md` → 20, `lg` → 32. */
  size?: ProgressSize;
  /** Direction of the bar fill; `circle`, `ring` and `spinner` ignore it. */
  orientation?: 'horizontal' | 'vertical';
  /** Unknown progress; hides the value. */
  indeterminate?: boolean;
  /** Shows the percentage as text. */
  showValue?: boolean;
  /** Color intent. */
  tone?: 'primary' | 'success' | 'danger';
  /** Accessible name; for `spinner` it overrides the status label. */
  label?: string;
  /** Overrides for the rendered value text and the `spinner` status label. */
  texts?: { value?: string; label?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_VALUE_TEXT = defaultMessages['progress.value'];
const DEFAULT_SPINNER_LABEL = defaultMessages['spinner.label'];

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);

export const Progress = (inputProps: ProgressProps) => {
  const props = useDefaults('Progress', inputProps);
  const part = useParts<ProgressPart>('progress', props);
  const {
    value = 0,
    max = 100,
    shape = 'bar',
    size = 'md',
    orientation = 'horizontal',
    indeterminate = false,
    showValue = false,
    tone = 'primary',
    label,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Progress', rootRef, color, background);

  const safeMax = max > 0 ? max : 100;
  const clamped = indeterminate || !Number.isFinite(value) ? 0 : clamp(value, safeMax); // NaN or Infinity read as 0
  const percent = Math.round((clamped / safeMax) * 100);

  const valueText = (texts?.value ?? ctxTexts?.['progress.value'] ?? DEFAULT_VALUE_TEXT).replace(
    '{percent}',
    String(percent)
  );

  const isSpinner = shape === 'spinner';
  const spinnerName = label ?? texts?.label ?? ctxTexts?.['spinner.label'] ?? DEFAULT_SPINNER_LABEL;
  const isVertical = shape === 'bar' && orientation === 'vertical';
  const isIndeterminate = indeterminate || isSpinner;
  const valueShown = showValue && !isIndeterminate;

  const root = part('root', { style: colorStyle('progress', color, background) });
  const track = part('track');
  const fill = part('fill');
  const valuePart = part('value');
  const circle = part('circle', { className: 'fkc-spinner__circle' });

  return (
    <div
      {...rest}
      ref={rootRef}
      role={isSpinner ? 'status' : 'progressbar'}
      className={root.className}
      style={root.style}
      aria-label={isSpinner ? spinnerName : label}
      aria-busy={isSpinner ? 'true' : undefined}
      aria-valuenow={isIndeterminate ? undefined : clamped}
      aria-valuemin={isSpinner ? undefined : 0}
      aria-valuemax={isSpinner ? undefined : safeMax}
      // aria-orientation is not allowed on role=progressbar (ARIA 1.2); the direction is a visual detail
      data-fkc-shape={shape}
      data-fkc-size={isSpinner ? size : undefined}
      data-fkc-orientation={isVertical ? 'vertical' : undefined}
      data-fkc-tone={tone}
      data-fkc-state={isIndeterminate ? 'indeterminate' : undefined}
      data-fkc-percent={isIndeterminate ? undefined : String(percent)}
    >
      {isSpinner ? (
        <span className={circle.className} style={circle.style} aria-hidden="true" />
      ) : shape === 'bar' ? (
        <span className={track.className} style={track.style} aria-hidden="true">
          <span
            className={fill.className}
            style={{
              ...fill.style,
              ...(indeterminate
                ? null
                : isVertical
                  ? { blockSize: `${percent}%` }
                  : { inlineSize: `${percent}%` })
            }}
          />
        </span>
      ) : (
        <svg
          className={track.className}
          style={track.style}
          viewBox="0 0 42 42"
          aria-hidden="true"
        >
          <circle className={fill.className} style={fill.style} cx="21" cy="21" r="15.9155" pathLength={100}
            strokeDasharray={indeterminate ? undefined : `${percent} ${100 - percent}`} />
        </svg>
      )}
      {valueShown ? (
        <span className={valuePart.className} style={valuePart.style}>
          {valueText}
        </span>
      ) : null}
    </div>
  );
};

Progress.displayName = 'Progress';
