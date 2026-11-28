'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import type { HsvColor } from './color';

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

function useDrag() {
  const active = useRef(false);
  const [dragging, setDragging] = useState(false);

  const start = (event: PointerEvent<HTMLElement>) => {
    active.current = true;
    setDragging(true);
    if (typeof event.currentTarget.setPointerCapture === 'function' && event.pointerId !== undefined) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const end = (event: PointerEvent<HTMLElement>) => {
    if (!active.current) return;
    active.current = false;
    setDragging(false);
    if (typeof event.currentTarget.releasePointerCapture === 'function' && event.pointerId !== undefined) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // The pointer may already have been released by the browser.
      }
    }
  };

  return { dragging, active, start, end };
}

function moveWithKeys(
  event: KeyboardEvent<HTMLElement>,
  value: number,
  max: number,
  onChange: (value: number) => void
): boolean {
  const step = event.shiftKey ? 10 : 1;
  let next: number | null = null;
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      next = value + step;
      break;
    case 'ArrowLeft':
    case 'ArrowDown':
      next = value - step;
      break;
    case 'PageUp':
      next = value + 10;
      break;
    case 'PageDown':
      next = value - 10;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = max;
      break;
    default:
      return false;
  }
  event.preventDefault();
  onChange(clamp(next, 0, max));
  return true;
}

export interface StripSliderProps {
  label: string;
  value: number;
  max: number;
  valueText: string;
  className: string;
  style?: CSSProperties;
  disabled?: boolean;
  readOnly?: boolean;
  onChange: (value: number) => void;
}

/** A horizontal hue/alpha slider: pointer drag with capture plus full keyboard support. */
export function StripSlider({
  label,
  value,
  max,
  valueText,
  className,
  style,
  disabled,
  readOnly,
  onChange
}: StripSliderProps) {
  const { dragging, active, start, end } = useDrag();
  const locked = Boolean(disabled || readOnly);

  const fromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    onChange(Math.round(ratio * max));
  };

  return (
    <div
      className={className}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      aria-disabled={locked || undefined}
      tabIndex={locked ? -1 : 0}
      style={style}
      onPointerDown={(event) => {
        if (locked) return;
        event.preventDefault();
        start(event);
        fromPointer(event);
      }}
      onPointerMove={(event) => {
        if (active.current && !locked) fromPointer(event);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onKeyDown={(event) => {
        if (locked) return;
        moveWithKeys(event, value, max, onChange);
      }}
    >
      <span
        className="fkc-color-picker__thumb"
        data-fkc-dragging={dragging ? '' : undefined}
        aria-hidden="true"
        style={{ insetInlineStart: `${(value / max) * 100}%`, insetBlockStart: '50%' }}
      />
    </div>
  );
}

export interface SaturationAreaProps {
  color: HsvColor;
  saturationLabel: string;
  brightnessLabel: string;
  valueText: string;
  disabled?: boolean;
  readOnly?: boolean;
  onChange: (patch: Pick<HsvColor, 's' | 'v'>) => void;
}

/** The saturation × brightness plane. Two named sliders share the same visual thumb. */
export function SaturationArea({
  color,
  saturationLabel,
  brightnessLabel,
  valueText,
  disabled,
  readOnly,
  onChange
}: SaturationAreaProps) {
  const { dragging, active, start, end } = useDrag();
  const locked = Boolean(disabled || readOnly);

  const fromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    onChange({ s: Math.round(x * 100), v: Math.round((1 - y) * 100) });
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (locked) return;
    const step = event.shiftKey ? 10 : 1;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        onChange({ s: clamp(Math.round(color.s) - step, 0, 100), v: Math.round(color.v) });
        break;
      case 'ArrowRight':
        event.preventDefault();
        onChange({ s: clamp(Math.round(color.s) + step, 0, 100), v: Math.round(color.v) });
        break;
      case 'ArrowDown':
        event.preventDefault();
        onChange({ s: Math.round(color.s), v: clamp(Math.round(color.v) - step, 0, 100) });
        break;
      case 'ArrowUp':
        event.preventDefault();
        onChange({ s: Math.round(color.s), v: clamp(Math.round(color.v) + step, 0, 100) });
        break;
      default:
        moveWithKeys(event, Math.round(color.s), 100, (s) =>
          onChange({ s, v: Math.round(color.v) })
        );
    }
  };

  const hitProps = (label: string, now: number) => ({
    className: 'fkc-color-picker__area-hit',
    role: 'slider' as const,
    'aria-label': label,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': now,
    'aria-valuetext': valueText,
    'aria-disabled': locked || undefined,
    tabIndex: locked ? -1 : 0,
    onKeyDown: keys
  });

  return (
    <div
      className="fkc-color-picker__area"
      style={{ '--fkc-color-picker-hue': `hsl(${Math.round(color.h)} 100% 50%)` } as CSSProperties}
      onPointerDown={(event) => {
        if (locked) return;
        event.preventDefault();
        start(event);
        fromPointer(event);
      }}
      onPointerMove={(event) => {
        if (active.current && !locked) fromPointer(event);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <div {...hitProps(saturationLabel, Math.round(color.s))} />
      <div {...hitProps(brightnessLabel, Math.round(color.v))} />
      <span
        className="fkc-color-picker__thumb"
        data-fkc-dragging={dragging ? '' : undefined}
        aria-hidden="true"
        style={{ insetInlineStart: `${color.s}%`, insetBlockStart: `${100 - color.v}%` }}
      />
    </div>
  );
}

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperConstructor {
  new (): { open: () => Promise<EyeDropperResult> };
}

/** Only rendered when the browser exposes the EyeDropper API. */
export function EyedropperButton({
  label,
  disabled,
  onPick
}: {
  label: string;
  disabled?: boolean;
  onPick: (hex: string) => void;
}) {
  const pick = async () => {
    const EyeDropperApi = (window as unknown as { EyeDropper?: EyeDropperConstructor }).EyeDropper;
    if (!EyeDropperApi) return;
    try {
      const result = await new EyeDropperApi().open();
      if (result?.sRGBHex) onPick(result.sRGBHex);
    } catch {
      // The user dismissed the picker — keep the current colour.
    }
  };

  return (
    <button
      type="button"
      className="fkc-color-picker__eyedropper"
      aria-label={label}
      disabled={disabled}
      onClick={() => void pick()}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
        <path
          d="M14 4l6 6M4 20l4.5-1.5L19 8a2 2 0 0 0-3-3L5.5 15.5zM4 20l3-3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function SwatchButton({
  hex,
  label,
  selected,
  disabled,
  onSelect
}: {
  hex: string;
  label: string;
  selected: boolean;
  disabled?: boolean;
  onSelect: (hex: string) => void;
}) {
  return (
    <button
      type="button"
      className="fkc-color-picker__swatch"
      style={{ backgroundColor: hex }}
      aria-label={label}
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onSelect(hex)}
    />
  );
}
