/**
 * Theme generator — T2.8: OKLCH scales stepped by target
 * lightness, plus the OKLCH ↔ sRGB conversion used to build custom themes.
 *
 * Source of the maths: CSS Color 4 (OKLab/OKLCH conversion equations) and
 * WCAG 2.x relative luminance. Implemented from the specifications — no
 * third-party library code (legal/clean-room.md).
 */

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/** Target OKLCH lightness per step (light → dark ladder, deterministic). */
const LIGHTNESS = {
  50: 0.97,
  100: 0.94,
  200: 0.88,
  300: 0.8,
  400: 0.7,
  500: 0.6,
  600: 0.52,
  700: 0.44,
  800: 0.36,
  900: 0.28,
  950: 0.2
};

const clamp01 = (value) => Math.min(1, Math.max(0, value));

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
}

function rgbToHex(rgb) {
  return (
    '#' +
    rgb
      .map((c) => Math.round(clamp01(c) * 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** sRGB hex → OKLCH { l, c, h } (h in degrees, 0..360). */
export function srgbToOklch(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const c = Math.hypot(a, bb);
  let h = (Math.atan2(bb, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h };
}

/** OKLCH { l, c, h } → sRGB hex (out-of-gamut channels are clamped). */
export function oklchToSrgb({ l, c, h }) {
  const radians = (h * Math.PI) / 180;
  const a = c * Math.cos(radians);
  const bb = c * Math.sin(radians);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * bb;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * bb;
  const s_ = l - 0.0894841775 * a - 1.291485548 * bb;

  const l3 = l_ ** 3;
  const m3 = m_ ** 3;
  const s3 = s_ ** 3;

  const r = 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const g = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const b = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

  return rgbToHex([r, g, b].map(toGamma));
}

/**
 * Generates a 50..950 scale from a seed colour: the seed's hue is preserved,
 * the chroma tapers towards the extremes, and the lightness follows the fixed
 * perceptual ladder (deterministic — same seed, same scale).
 */
export function generateScale(seedHex, { steps = STEPS } = {}) {
  const seed = srgbToOklch(seedHex);
  const scale = {};
  for (const step of steps) {
    const l = LIGHTNESS[step] ?? seed.l;
    // chroma tapers towards the ends so light tints and dark shades stay usable
    const taper = Math.max(0.25, 1 - Math.abs(l - 0.6) * 1.1);
    const c = seed.c * taper;
    scale[step] = oklchToSrgb({ l, c, h: seed.h });
  }
  return scale;
}

/** WCAG 2.x contrast ratio between two hex colours (1..21). */
export function contrastRatio(a, b) {
  const luminance = (hex) => {
    const [r, g, b2] = hexToRgb(hex).map(toLinear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Picks the first step whose contrast against `background` meets `minimum`
 * (used when a theme needs an "on-<colour>" partner automatically).
 */
export function pickStepForContrast(scale, background, minimum = 4.5) {
  for (const step of STEPS) {
    if (contrastRatio(scale[step], background) >= minimum) return step;
  }
  return null;
}

export { STEPS };
