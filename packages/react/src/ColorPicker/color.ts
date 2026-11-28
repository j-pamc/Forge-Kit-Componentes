/** Colour maths for ColorPicker — HSV model, HEX/RGB/HSL parsing and formatting. */

export interface HsvColor {
  h: number;
  s: number;
  v: number;
  a: number;
}

export type ColorFormat = 'hex' | 'rgb' | 'hsl';

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

/** The light-theme chart tokens; used when the CSS custom properties are not available (SSR/tests). */
const CHART_FALLBACKS = [
  '#e66d0a',
  '#3f6c8f',
  '#7a8b3a',
  '#8a4f7d',
  '#c9a23a',
  '#2f8f83',
  '#b5475a',
  '#6b625b'
];

const RECENT_KEY = 'fkc-color-picker-recent';
const MAX_RECENT = 6;

/** Lowercase #rgb/#rgba/#rrggbb/#rrggbbaa, or null. Other CSS colour strings are not hex. */
export function normaliseHex(input: string | undefined | null): string | null {
  if (!input) return null;
  const match = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(input.trim());
  if (!match) return null;
  const raw = match[1]!.toLowerCase();
  const full = raw.length <= 4 ? raw.split('').map((char) => char + char).join('') : raw;
  return `#${full}`;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function hsvToRgb(color: HsvColor): Rgb {
  const h = ((color.h % 360) + 360) % 360;
  const s = clamp(color.s, 0, 100) / 100;
  const v = clamp(color.v, 0, 100) / 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rgb: [number, number, number];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return {
    r: Math.round((rgb[0] + m) * 255),
    g: Math.round((rgb[1] + m) * 255),
    b: Math.round((rgb[2] + m) * 255)
  };
}

export function rgbToHsv({ r, g, b }: Rgb): HsvColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / delta + 2) * 60;
    else h = ((rn - gn) / delta + 4) * 60;
  }
  // Keep fractional channels: rounding here would change an exact hex on a round trip.
  return {
    h: ((h % 360) + 360) % 360,
    s: max === 0 ? 0 : (delta / max) * 100,
    v: max * 100,
    a: 1
  };
}

export function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === rn) h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / delta + 2) * 60;
    else h = ((rn - gn) / delta + 4) * 60;
  }
  return { h: ((h % 360) + 360) % 360, s: s * 100, l: l * 100 };
}

/** Alpha is stored in 8 bits: every format must agree on whether the colour is translucent. */
const alphaByte = (alpha: number): number => Math.round(clamp(alpha, 0, 1) * 255);

/** Lowercase #rrggbb, with #rrggbbaa when the colour is translucent. */
export function colorToHex(color: HsvColor): string {
  const { r, g, b } = hsvToRgb(color);
  const part = (value: number) => clamp(value, 0, 255).toString(16).padStart(2, '0');
  const base = `#${part(r)}${part(g)}${part(b)}`;
  const alpha = alphaByte(color.a);
  return alpha >= 255 ? base : `${base}${part(alpha)}`;
}

/** One decimal is enough to recover every 8-bit channel from HSL (verified over the full gamut). */
const decimal = (value: number): number => Number(value.toFixed(1));

/** The string shown in the value input for the active format. */
export function formatColor(color: HsvColor, format: ColorFormat): string {
  if (format === 'hex') return colorToHex(color);
  const { r, g, b } = hsvToRgb(color);
  const byte = alphaByte(color.a);
  const alpha = Number((byte / 255).toFixed(3));
  const translucent = byte < 255;
  if (format === 'rgb') {
    return translucent ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`;
  }
  const hsl = rgbToHsl({ r, g, b });
  const hue = decimal(hsl.h);
  const saturation = decimal(hsl.s);
  const lightness = decimal(hsl.l);
  return translucent
    ? `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`
    : `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/** HSL (degrees, percent, percent) to HSV through 8-bit RGB, the single source of truth for every control. */
export function hslToHsv(h: number, s: number, l: number): HsvColor {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const light = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let parts: [number, number, number];
  if (hue < 60) parts = [c, x, 0];
  else if (hue < 120) parts = [x, c, 0];
  else if (hue < 180) parts = [0, c, x];
  else if (hue < 240) parts = [0, x, c];
  else if (hue < 300) parts = [x, 0, c];
  else parts = [c, 0, x];
  return rgbToHsv({
    r: Math.round((parts[0] + m) * 255),
    g: Math.round((parts[1] + m) * 255),
    b: Math.round((parts[2] + m) * 255)
  });
}

/** Accepts hex, rgb()/rgba() and hsl()/hsla(), including the modern space/slash syntax. */
export function parseColorInput(input: string | undefined | null): HsvColor | null {
  if (!input) return null;
  const raw = input.trim().toLowerCase();
  const hex = normaliseHex(raw);
  if (hex) {
    const body = hex.slice(1);
    const alpha = body.length === 8 ? parseInt(body.slice(6, 8), 16) / 255 : 1;
    return {
      ...rgbToHsv({
        r: parseInt(body.slice(0, 2), 16),
        g: parseInt(body.slice(2, 4), 16),
        b: parseInt(body.slice(4, 6), 16)
      }),
      a: alpha
    };
  }

  const alphaOf = (value: string | undefined): number => {
    if (value === undefined) return 1;
    return clamp(value.endsWith('%') ? Number(value.slice(0, -1)) / 100 : Number(value), 0, 1);
  };

  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(
    raw
  );
  if (rgb) {
    return {
      ...rgbToHsv({
        r: clamp(Number(rgb[1]), 0, 255),
        g: clamp(Number(rgb[2]), 0, 255),
        b: clamp(Number(rgb[3]), 0, 255)
      }),
      a: alphaOf(rgb[4])
    };
  }

  const hsl = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(
    raw
  );
  if (hsl) {
    return { ...hslToHsv(Number(hsl[1]), Number(hsl[2]), Number(hsl[3])), a: alphaOf(hsl[4]) };
  }
  return null;
}

/** The eight theme chart colours, resolved from CSS when available, plus black and white. */
/** The swatches the server can render: the chart fallbacks, black and white. */
export const fallbackSwatches = (): string[] => [...CHART_FALLBACKS, '#000000', '#ffffff'];

export function defaultSwatches(): string[] {
  let resolved = CHART_FALLBACKS;
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const style = window.getComputedStyle(document.documentElement);
    const fromCss = CHART_FALLBACKS.map((fallback, index) =>
      normaliseHex(style.getPropertyValue(`--fkc-chart-${index + 1}`)) ?? fallback
    );
    resolved = fromCss;
  }
  return [...resolved, '#000000', '#ffffff'];
}

/** Recent colours are per tab (sessionStorage) and never persist across browser sessions. */
export function readRecent(): string[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.sessionStorage?.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && normaliseHex(item) !== null).slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

export function pushRecent(hex: string): string[] {
  const next = [hex, ...readRecent().filter((item) => item !== hex)].slice(0, MAX_RECENT);
  try {
    window.sessionStorage?.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage can be disabled; the in-memory row still works for this render.
  }
  return next;
}
