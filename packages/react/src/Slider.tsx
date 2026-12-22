'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent
} from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useForgeKC } from './context';
import { FieldMessages, useFieldMeta } from './field-meta';
import { messagesFor } from '@forgekc/core';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type SliderValue = number | [number, number];
export type SliderSize = 'sm' | 'md' | 'lg';
export type SliderOrientation = 'horizontal' | 'vertical';
export type SliderInput = boolean | 'start' | 'end';
export type SliderPart =
  | 'label'
  | 'track'
  | 'fill'
  | 'marks'
  | 'mark'
  | 'mark-label'
  | 'thumb'
  | 'value'
  | 'inputs'
  | 'input'
  | 'tooltip';
type SliderPartsProps = PartsProps<SliderPart>;

export interface SliderMark {
  /** Position of the tick on the same scale as the value. */
  value: number;
  /** Visible caption shown under the tick. */
  label?: string;
}

/** A mark is either a bare value or `{ value, label }`. */
export type SliderMarkInput = number | SliderMark;

/**
 * `className`, `style` and every root `<div>` attribute land on the root. The attributes that
 * belong to the native controls (`name`, `value`, `disabled`) keep going to the hidden inputs
 * and the thumbs; `aria-describedby` from the field meta is applied to each thumb.
 */
export interface SliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>,
    SliderPartsProps {
  /** Controlled value, a number or a [start, end] pair. */
  value?: SliderValue;
  /** Initial value when the slider is uncontrolled. */
  defaultValue?: SliderValue;
  /** Receives the value, never the event. */
  onChange?: (value: SliderValue) => void;
  /** Lowest selectable value. */
  min?: number;
  /** Highest selectable value. */
  max?: number;
  /** Increment used by the keyboard and by pointer snapping. */
  step?: number;
  /** When present, the thumb only snaps to these values and arrows move between them. */
  values?: number[];
  /** Accessible name of the single thumb. */
  label?: string;
  /** Disables every thumb and the pointer interaction. */
  disabled?: boolean;
  /** Direction of the scale. */
  orientation?: SliderOrientation;
  /** Shows the current value next to the track and in a tooltip while dragging. */
  showValue?: boolean;
  /** Ticks drawn along the track; a numeric mark is a value without a caption. */
  marks?: SliderMarkInput[];
  /** Shows one numeric field beside the slider; a range shows two unless `start`/`end` limits them. */
  input?: SliderInput;
  /** Thumb, track and value size token. */
  size?: SliderSize;
  /** Form field name carried by the hidden input. */
  name?: string;
  /** Help text linked to the thumbs by `aria-describedby`. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the visible message. */
  error?: boolean | string;
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('slider');

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const decimalsOf = (value: number) => {
  const text = String(value);
  // 1e-7 prints in exponent form: count the mantissa decimals plus the exponent.
  const exponent = /e-(\d+)$/.exec(text);
  const [mantissa = ''] = text.split(/e/i);
  const fraction = mantissa.includes('.') ? mantissa.split('.')[1]!.length : 0;
  return fraction + (exponent ? Number(exponent[1]) : 0);
};

const isRtl = (node: HTMLElement) => {
  const owner = node.ownerDocument;
  const closest = node.closest('[dir]');
  const dir =
    closest?.getAttribute('dir') ??
    owner?.documentElement?.getAttribute('dir') ??
    owner?.body?.getAttribute('dir');
  return dir === 'rtl';
};

interface SliderFieldProps {
  value: number;
  min: number;
  max: number;
  label: string;
  disabled: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  style?: CSSProperties;
  /** Commits a raw number and returns the value the slider actually accepted. */
  onCommit: (raw: number) => number;
  /** Moves by whole allowed values (or by `step`) and returns the accepted value. */
  onStep: (direction: number) => number;
}

/** A NumberInput-like field that commits on Enter or blur and never owns the slider value. */
function SliderField({
  value,
  min,
  max,
  label,
  disabled,
  invalid,
  describedBy,
  className,
  style,
  onCommit,
  onStep
}: SliderFieldProps) {
  const [draft, setDraft] = useState(() => String(value));
  const [focused, setFocused] = useState(false);
  const [parseInvalid, setParseInvalid] = useState(false);

  useEffect(() => {
    if (focused) return;
    setDraft(String(value));
    setParseInvalid(false);
  }, [value, focused]);

  const parseDraft = (): number | null => {
    const text = draft.trim().replace(/\s/g, '').replace(',', '.');
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return null;
    const parsed = Number(text);
    return Number.isFinite(parsed) ? parsed : null;
  };

  const commit = (revertInvalid: boolean) => {
    const parsed = parseDraft();
    if (parsed === null) {
      setParseInvalid(!revertInvalid);
      if (revertInvalid) setDraft(String(value));
      return;
    }
    const next = onCommit(parsed);
    setParseInvalid(false);
    setDraft(String(next));
  };

  const stepBy = (direction: number) => {
    const next = onStep(direction);
    setParseInvalid(false);
    setDraft(String(next));
  };

  return (
    <input
      className={className}
      style={style}
      type="text"
      inputMode="decimal"
      role="spinbutton"
      value={draft}
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-invalid={invalid || parseInvalid ? true : undefined}
      aria-describedby={describedBy}
      disabled={disabled}
      onChange={(event) => {
        setDraft(event.target.value);
        setParseInvalid(false);
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        commit(true);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit(false);
          return;
        }
        if (event.key === 'ArrowUp' || event.key === 'PageUp') {
          event.preventDefault();
          stepBy(event.key === 'PageUp' ? 10 : 1);
          return;
        }
        if (event.key === 'ArrowDown' || event.key === 'PageDown') {
          event.preventDefault();
          stepBy(event.key === 'PageDown' ? -10 : -1);
        }
      }}
    />
  );
}

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(inputProps, ref) {
  const props = useDefaults('Slider', inputProps);
  const part = useParts<SliderPart>('slider', props);
  const {
    value,
    defaultValue,
    onChange,
    min = 0,
    max = 100,
    step = 1,
    values: allowedProp,
    label,
    disabled = false,
    orientation = 'horizontal',
    showValue = false,
    marks,
    input,
    size = 'md',
    name,
    hint,
    error,
    fullWidth = false,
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
  const meta = useFieldMeta({ hint, error });
  const rootRef = useRef<HTMLDivElement>(null);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  useContrastWarning('Slider', rootRef, color, background);

  const isControlled = value !== undefined;
  const [inner, setInner] = useState<SliderValue>(() => {
    if (defaultValue !== undefined) return defaultValue;
    return Array.isArray(value) ? [min, max] : min;
  });
  const current: SliderValue = isControlled ? value : inner;
  const range = Array.isArray(current);
  // A range is always rendered low→high: [80, 20] must not produce crossed thumbs.
  const pair: [number, number] = range
    ? [Math.min((current as [number, number])[0], (current as [number, number])[1]), Math.max((current as [number, number])[0], (current as [number, number])[1])]
    : [current as number, current as number];
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const safeMax = Math.max(min, max);
  const stepValue = step > 0 ? step : 1;
  // Snapping must keep the decimals of both the step and the minimum: min=0.5, step=1 → 0.5, 1.5, …
  const decimals = Math.max(decimalsOf(stepValue), decimalsOf(min));
  const allowed = (allowedProp ?? [])
    .filter((number) => Number.isFinite(number))
    .map((number) => clamp(number, min, safeMax))
    .sort((a, b) => a - b)
    .filter((number, index, list) => index === 0 || number !== list[index - 1]);
  const allowedDecimals = allowed.reduce(
    (maxDecimals, number) => Math.max(maxDecimals, decimalsOf(number)),
    decimals
  );
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const dragging = useRef<number | null>(null);

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    ctxTexts?.[`slider.${key}`] ?? DEFAULT_TEXTS[key];

  const percentOf = (number: number) =>
    safeMax === min ? 0 : ((clamp(number, min, safeMax) - min) / (safeMax - min)) * 100;

  const normalize = (raw: number, low: number, high: number) => {
    if (!Number.isFinite(raw)) return low;
    const floor = Math.min(low, high);
    const ceiling = Math.max(low, high);

    if (allowed.length > 0) {
      const candidates = allowed.filter((number) => number >= floor && number <= ceiling);
      if (candidates.length > 0) {
        let best = candidates[0]!;
        for (const candidate of candidates) {
          if (Math.abs(candidate - raw) < Math.abs(best - raw)) best = candidate;
        }
        return Number(best.toFixed(allowedDecimals));
      }
    }

    const clamped = clamp(raw, floor, ceiling);
    const snapped = min + Math.round((clamped - min) / stepValue) * stepValue;
    return Number(clamp(snapped, floor, ceiling).toFixed(decimals));
  };

  const commit = (next: SliderValue) => {
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const apply = (index: number, raw: number): number => {
    const low = index === 0 ? min : range ? pair[0] : min;
    const high = index === 1 ? safeMax : range ? pair[1] : safeMax;
    const next = normalize(raw, Math.min(low, high), Math.max(low, high));

    if (range) {
      const nextPair: [number, number] = index === 0 ? [next, pair[1]] : [pair[0], next];
      if (nextPair[0] === pair[0] && nextPair[1] === pair[1]) return next;
      commit(nextPair);
      return next;
    }

    if (next === pair[0]) return next;
    commit(next);
    return next;
  };

  const nextValueFor = (index: number, direction: number): number => {
    const valueNow = pair[index]!;
    if (allowed.length > 0) {
      const last = allowed.length - 1;
      const exact = allowed.indexOf(valueNow);
      if (exact >= 0) return allowed[clamp(exact + direction, 0, last)]!;

      // The current value is off-list (for example after an external update): the first press
      // must land on the adjacent allowed value, not skip two entries.
      if (direction > 0) {
        const above = allowed.findIndex((number) => number > valueNow);
        const start = above < 0 ? last : above;
        return allowed[clamp(start + direction - 1, 0, last)]!;
      }
      let below = -1;
      for (let position = 0; position < allowed.length; position += 1) {
        if (allowed[position]! < valueNow) below = position;
      }
      const start = below < 0 ? 0 : below;
      return allowed[clamp(start + direction + 1, 0, last)]!;
    }
    return valueNow + direction * stepValue;
  };

  const stepFor = (index: number, direction: number) =>
    apply(index, nextValueFor(index, direction));

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (disabled) return;
    const rtl = orientation === 'horizontal' && isRtl(event.currentTarget);
    const valueNow = pair[index]!;
    let next: number | null = null;

    switch (event.key) {
      case 'ArrowRight':
        next = nextValueFor(index, rtl ? -1 : 1);
        break;
      case 'ArrowUp':
        next = nextValueFor(index, 1);
        break;
      case 'ArrowLeft':
        next = nextValueFor(index, rtl ? 1 : -1);
        break;
      case 'ArrowDown':
        next = nextValueFor(index, -1);
        break;
      case 'PageUp':
        next = nextValueFor(index, 10);
        break;
      case 'PageDown':
        next = nextValueFor(index, -10);
        break;
      case 'Home':
        next = allowed.length > 0 ? allowed[0]! : min;
        break;
      case 'End':
        next = allowed.length > 0 ? allowed[allowed.length - 1]! : safeMax;
        break;
      default:
        return;
    }

    event.preventDefault();
    if (next === valueNow) return;
    apply(index, next);
  };

  const fractionOf = (event: PointerEvent<HTMLDivElement>) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return null;
    let fraction: number;
    if (orientation === 'horizontal') {
      fraction = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0;
      if (isRtl(event.currentTarget)) fraction = 1 - fraction;
    } else {
      fraction = rect.height > 0 ? 1 - (event.clientY - rect.top) / rect.height : 0;
    }
    return clamp(fraction, 0, 1);
  };

  const nearestIndex = (raw: number) => {
    if (!range) return 0;
    return Math.abs(raw - pair[0]) <= Math.abs(raw - pair[1]) ? 0 : 1;
  };

  const stopDrag = () => {
    dragging.current = null;
    setDragIndex(null);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const fraction = fractionOf(event);
    if (fraction === null) return;
    const raw = min + fraction * (safeMax - min);
    const index = nearestIndex(raw);
    dragging.current = index;
    setDragIndex(index);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    thumbRefs.current[index]?.focus();
    apply(index, raw);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || dragging.current === null) return;
    const fraction = fractionOf(event);
    if (fraction === null) return;
    apply(dragging.current, min + fraction * (safeMax - min));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current === null) return;
    stopDrag();
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  const selectMark = (markValue: number) => {
    if (disabled) return;
    apply(nearestIndex(markValue), markValue);
  };

  const thumbStyle = (number: number): CSSProperties =>
    orientation === 'horizontal'
      ? { insetInlineStart: `${percentOf(number)}%` }
      : { insetBlockEnd: `${percentOf(number)}%` };

  const fillStyle = (): CSSProperties => {
    const start = percentOf(pair[0]);
    const end = percentOf(range ? pair[1] : pair[0]);
    return orientation === 'horizontal'
      ? { insetInlineStart: `${start}%`, inlineSize: `${Math.max(0, end - start)}%` }
      : { insetBlockEnd: `${start}%`, blockSize: `${Math.max(0, end - start)}%` };
  };

  const markStyle = (number: number): CSSProperties =>
    orientation === 'horizontal'
      ? { insetInlineStart: `${percentOf(number)}%` }
      : { insetBlockEnd: `${percentOf(number)}%` };

  const valueText = range ? `${pair[0]} – ${pair[1]}` : String(pair[0]);
  const root = part('root', { style: colorStyle('slider', color, background) });
  const labelPart = part('label');
  const trackPart = part('track');
  const marksPart = part('marks');
  const valuePart = part('value');
  const inputsPart = part('inputs');
  const inputPart = part('input');
  const tooltipPart = part('tooltip');

  const markList = (marks ?? [])
    .map((mark) => (typeof mark === 'number' ? { value: mark } : mark))
    .filter((mark) => Number.isFinite(mark.value));
  const hasInput = input !== undefined && input !== false;
  const showStartField = hasInput && (range ? input !== 'end' : true);
  const showEndField = hasInput && range && input !== 'start';
  const hasInputs = showStartField || showEndField;
  const fieldLabel = (index: number) =>
    range ? textOf(index === 0 ? 'minimum' : 'maximum') : (label ?? textOf('thumb'));

  return withTooltip(
    <div
      {...rest}
      ref={setRootRef}
      className={root.className}
      style={root.style}
      data-fkc-orientation={orientation}
      data-fkc-size={size}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-full={fullWidth ? '' : undefined}
      data-fkc-input={hasInputs ? '' : undefined}
    >
      {label ? <span {...labelPart}>{label}</span> : null}
      <div
        {...trackPart}
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={stopDrag}
      >
        <span {...part('fill', { style: fillStyle() })} aria-hidden="true" />
        {markList.length > 0 ? (
          <span {...marksPart}>
            {markList.map((mark, index) => (
              <button
                key={`${mark.value}-${index}`}
                {...part('mark', { style: markStyle(mark.value) })}
                type="button"
                aria-label={mark.label ?? String(mark.value)}
                disabled={disabled}
                tabIndex={-1}
                onClick={() => selectMark(mark.value)}
                onPointerDown={(event) => event.stopPropagation()}
              >
                {/* Only the tick is decorative: captions stay readable (T1253). */}
                <span className="fkc-slider__tick" aria-hidden="true" />
                {mark.label ? <span {...part('mark-label')}>{mark.label}</span> : null}
              </button>
            ))}
          </span>
        ) : null}
        {(range ? pair : [pair[0]]).map((number, index) => (
          <button
            key={index}
            {...part('thumb', { style: thumbStyle(number) })}
            ref={(node) => {
              thumbRefs.current[index] = node;
            }}
            type="button"
            role="slider"
            aria-valuenow={number}
            aria-valuemin={index === 0 ? min : range ? pair[0] : min}
            aria-valuemax={index === 1 ? safeMax : range ? pair[1] : safeMax}
            aria-orientation={orientation}
            aria-label={
              range
                ? textOf(index === 0 ? 'minimum' : 'maximum')
                : (label ?? ctxTexts?.['slider.thumb'] ?? DEFAULT_TEXTS.thumb)
            }
            aria-invalid={meta.invalid ? 'true' : undefined}
            aria-describedby={meta.describedBy}
            disabled={disabled}
            onKeyDown={(event) => handleKeyDown(event, index)}
          />
        ))}
        {showValue && dragIndex !== null ? (
          <span
            {...tooltipPart}
            style={thumbStyle(pair[dragIndex] ?? pair[0])}
            aria-hidden="true"
          >
            {pair[dragIndex] ?? pair[0]}
          </span>
        ) : null}
      </div>
      {hasInputs ? (
        <div {...inputsPart}>
          {showStartField ? (
            <SliderField
              value={pair[0]}
              min={min}
              max={range ? pair[1] : safeMax}
              label={fieldLabel(0)}
              disabled={disabled}
              invalid={meta.invalid}
              describedBy={meta.describedBy}
              className={inputPart.className}
              style={inputPart.style}
              onCommit={(raw) => apply(0, raw)}
              onStep={(direction) => stepFor(0, direction)}
            />
          ) : null}
          {showEndField ? (
            <SliderField
              value={pair[1]}
              min={pair[0]}
              max={safeMax}
              label={fieldLabel(1)}
              disabled={disabled}
              invalid={meta.invalid}
              describedBy={meta.describedBy}
              className={inputPart.className}
              style={inputPart.style}
              onCommit={(raw) => apply(1, raw)}
              onStep={(direction) => stepFor(1, direction)}
            />
          ) : null}
        </div>
      ) : null}
      {showValue ? (
        <span {...valuePart} aria-live="off">
          {valueText}
        </span>
      ) : null}
      <FieldMessages meta={meta} hint={hint} />
      {name ? (
        range ? (
          <>
            <input type="hidden" name={name} value={pair[0]} readOnly disabled={disabled} />
            <input type="hidden" name={name} value={pair[1]} readOnly disabled={disabled} />
          </>
        ) : (
          <input type="hidden" name={name} value={pair[0]} readOnly disabled={disabled} />
        )
      ) : null}
    </div>,
    tooltip
  );
});

Slider.displayName = 'Slider';
