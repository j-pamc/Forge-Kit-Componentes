'use client';

import { useEffect, type CSSProperties, type RefObject } from 'react';
import type { ColorToken } from '@forgekc/tokens';

/**
 * Value of a component's `color` or `background` prop: a ForgeKC colour token (autocompleted and
 * typo-checked), `var(--fkc-color-…)`, or any CSS colour.
 */
export type ColorValue = ColorToken | `var(${ColorToken})` | (string & {});

/** Accepts `--my-token`, `var(--my-token)` or any CSS color (`#0b5fff`, `rgb(...)`, `oklch(...)`, named). */
export function cssColor(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.startsWith('--') ? `var(${trimmed})` : trimmed;
}

/**
 * Inline custom properties for a component's `color` and `background` props, so the value feeds the
 * component's own tokens (`--fkc-<name>-fg`, `--fkc-<name>-bg`) instead of overriding CSS directly.
 */
export function colorStyle(
  prefix: string,
  color: string | undefined,
  background: string | undefined,
  style?: CSSProperties
): CSSProperties | undefined {
  const fg = cssColor(color);
  const bg = cssColor(background);
  if (!fg && !bg) return style;
  return {
    ...style,
    ...(fg ? { [`--fkc-${prefix}-fg`]: fg } : null),
    ...(bg ? { [`--fkc-${prefix}-bg`]: bg } : null)
  } as CSSProperties;
}

export interface Rgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Parses the forms getComputedStyle returns (`rgb()`, `rgba()`) and hex colors; anything else is null. */
export function parseColor(value: string): Rgb | null {
  const text = value.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(text);
  if (hex) {
    const raw = hex[1]!;
    const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
    return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16), a: 1 };
  }
  const fn = /^rgba?\(\s*([0-9.]+)[\s,]+([0-9.]+)[\s,]+([0-9.]+)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/.exec(text);
  if (!fn) return null;
  const alpha = fn[4] === undefined ? 1 : fn[4].endsWith('%') ? Number(fn[4].slice(0, -1)) / 100 : Number(fn[4]);
  return { r: Number(fn[1]), g: Number(fn[2]), b: Number(fn[3]), a: alpha };
}

const channel = (value: number): number => {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

export function luminance({ r, g, b }: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2.x contrast ratio between two opaque colors, 1 to 21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [light, dark] = luminance(a) >= luminance(b) ? [a, b] : [b, a];
  return (luminance(light) + 0.05) / (luminance(dark) + 0.05);
}

/** Composites a translucent color over an opaque backdrop. */
export function over(top: Rgb, backdrop: Rgb): Rgb {
  return {
    r: top.r * top.a + backdrop.r * (1 - top.a),
    g: top.g * top.a + backdrop.g * (1 - top.a),
    b: top.b * top.a + backdrop.b * (1 - top.a),
    a: 1
  };
}

export interface ContrastSuggestion {
  token: string;
  value: string;
  ratio: number;
}

/** Candidate text colors offered when a pair fails: the semantic text tokens every theme defines. */
const TEXT_CANDIDATES = [
  '--fkc-color-text',
  '--fkc-color-text-muted',
  '--fkc-color-on-primary',
  '--fkc-color-on-secondary',
  '--fkc-color-primary',
  '--fkc-color-danger-text',
  '--fkc-color-success-text',
  '--fkc-color-warning-text',
  '--fkc-color-info-text'
];

/** The theme text tokens that pass `minimum` against `background`, best first (at most three). */
export function suggestTextColors(
  background: Rgb,
  read: (token: string) => string,
  minimum = 4.5
): ContrastSuggestion[] {
  const found: ContrastSuggestion[] = [];
  for (const token of TEXT_CANDIDATES) {
    const value = read(token);
    const parsed = value ? parseColor(value) : null;
    if (!parsed) continue;
    const ratio = contrastRatio(over(parsed, background), background);
    if (ratio >= minimum) found.push({ token, value, ratio });
  }
  return found.sort((x, y) => y.ratio - x.ratio).slice(0, 3);
}

const warned = new Set<string>();

function backdropOf(element: HTMLElement): Rgb {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const parsed = parseColor(getComputedStyle(node).backgroundColor);
    if (parsed && parsed.a > 0) {
      const base = parsed.a < 1 ? over(parsed, { r: 255, g: 255, b: 255, a: 1 }) : parsed;
      return base;
    }
  }
  return { r: 255, g: 255, b: 255, a: 1 };
}

/**
 * Development only: when the caller passes `color` or `background`, check the resulting text/background
 * pair against WCAG 2.x AA (4.5:1, or 3:1 for large text) and log the ratio with theme tokens that pass.
 * It never changes the rendering and does nothing in production or when neither prop is given.
 */
export function useContrastWarning(
  component: string,
  ref: RefObject<HTMLElement | null>,
  color: string | undefined,
  background: string | undefined,
  large = false
): void {
  const active = Boolean(color || background);
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !active) return;
    const element = ref.current;
    if (!element || typeof getComputedStyle !== 'function') return;
    const style = getComputedStyle(element);
    const fg = parseColor(style.color);
    if (!fg) return;
    const bg = backdropOf(element);
    const ratio = contrastRatio(over(fg, bg), bg);
    const minimum = large ? 3 : 4.5;
    if (ratio >= minimum) return;
    const root = getComputedStyle(document.documentElement);
    const options = suggestTextColors(bg, (token) => root.getPropertyValue(token).trim(), minimum);
    const hint = options.length
      ? ` Try one of: ${options.map((o) => `${o.token} (${o.ratio.toFixed(1)}:1)`).join(', ')}.`
      : ' Choose a lighter or darker color.';
    const message = `[ForgeKC] <${component}> text contrast is ${ratio.toFixed(2)}:1, below the WCAG 2.2 AA minimum of ${minimum}:1.${hint}`;
    if (!warned.has(message)) {
      warned.add(message);
      console.warn(message);
    }
  }, [component, ref, active, color, background, large]);
}
