/**
 * Spec tests — theme generator and contrast report
 *
 * The OKLCH conversion follows CSS Color 4; the ratios follow WCAG 2.x.
 * The report is asserted as content (deterministic HTML), not as a built file.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
// @ts-expect-error — ESM module without its own types
import { srgbToOklch, oklchToSrgb, generateScale, contrastRatio, pickStepForContrast } from '../scripts/theme.mjs';
// @ts-expect-error — ESM module without its own types
import { buildReportRows, renderContrastReport } from '../scripts/contrast-report.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const tokensPath = path.join(root, '..', 'src', 'tokens.json');
const loadDoc = () => JSON.parse(readFileSync(tokensPath, 'utf8'));

const HEX = /^#[0-9a-f]{6}$/;

describe('T2.8 — OKLCH conversion (CSS Color 4)', () => {
  it('white and black are the corners of the lightness axis with ~zero chroma', () => {
    const white = srgbToOklch('#ffffff');
    const black = srgbToOklch('#000000');
    expect(white.l).toBeCloseTo(1, 3);
    expect(white.c).toBeLessThan(0.001);
    expect(black.l).toBeCloseTo(0, 3);
    expect(black.c).toBeLessThan(0.001);
  });

  it('round-trips sRGB colours within one 8-bit step', () => {
    for (const hex of ['#2563eb', '#22c55e', '#f59e0b', '#dc2626', '#7c3aed']) {
      const back = oklchToSrgb(srgbToOklch(hex));
      expect(back, hex).toMatch(HEX);
      const channels = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const [a, b] = [channels(hex), channels(back)];
      for (let i = 0; i < 3; i++) {
        expect(Math.abs(a[i]! - b[i]!), `${hex} channel ${i}`).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('T2.8 — generateScale', () => {
  it('is deterministic and returns the full 50..950 ladder in valid hex', () => {
    const first = generateScale('#2563eb');
    const second = generateScale('#2563eb');
    expect(first).toEqual(second);
    expect(Object.keys(first)).toEqual([
      '50',
      '100',
      '200',
      '300',
      '400',
      '500',
      '600',
      '700',
      '800',
      '900',
      '950'
    ]);
    for (const hex of Object.values(first)) expect(hex).toMatch(HEX);
  });

  it('steps go from light to dark and keep the seed hue in the mid range', () => {
    const scale = generateScale('#2563eb');
    const lightness = Object.values(scale).map((hex) => srgbToOklch(hex as string).l);
    for (let i = 1; i < lightness.length; i++) {
      expect(lightness[i]!, `step ${i}`).toBeLessThan(lightness[i - 1]!);
    }
    const seedHue = srgbToOklch('#2563eb').h;
    for (const step of ['400', '500', '600', '700'] as const) {
      const hue = srgbToOklch(scale[step]).h;
      const distance = Math.min(Math.abs(hue - seedHue), 360 - Math.abs(hue - seedHue));
      expect(distance, `step ${step}`).toBeLessThan(12);
    }
  });

  it('a neutral seed produces neutral steps (no invented chroma)', () => {
    const scale = generateScale('#808080');
    for (const hex of Object.values(scale)) {
      const { c } = srgbToOklch(hex as string);
      expect(c).toBeLessThan(0.002);
    }
  });
});

describe('T2.8 — contrastRatio and pickStepForContrast', () => {
  it('matches the WCAG anchors (black/white 21:1, same colour 1:1, symmetric)', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrastRatio('#2563eb', '#2563eb')).toBeCloseTo(1, 5);
    expect(contrastRatio('#2563eb', '#ffffff')).toBeCloseTo(5.18, 1);
    expect(contrastRatio('#ffffff', '#2563eb')).toBeCloseTo(
      contrastRatio('#2563eb', '#ffffff'),
      5
    );
  });

  it('picks the first step that meets the contrast minimum (or null)', () => {
    const scale = generateScale('#2563eb');
    const step = pickStepForContrast(scale, '#ffffff', 4.5);
    expect(step).not.toBeNull();
    expect(contrastRatio(scale[step], '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(pickStepForContrast(scale, '#ffffff', 22)).toBeNull();
  });
});

describe('T2.8 — the HTML contrast report', () => {
  it('covers all canonical pairs and every one passes AA', () => {
    const rows = buildReportRows(loadDoc());
    expect(rows).toHaveLength(42);
    for (const row of rows) {
      expect(row.ratio, `${row.mode}: ${row.fg} over ${row.bg}`).toBeGreaterThanOrEqual(row.min);
      expect(row.pass).toBe(true);
    }
  });

  it('renders both modes, the summary, the pairs and the generator demo (deterministic)', () => {
    const doc = loadDoc();
    const html = renderContrastReport(doc);
    expect(renderContrastReport(doc)).toBe(html); // byte-stable
    expect(html).toContain('42/42 pairs pass');
    expect(html).not.toContain('FAIL');
    expect(html).toContain('id="light"');
    expect(html).toContain('id="dark"');
    expect(html).toContain('--fkc-color-text');
    expect(html).toContain('--fkc-color-bg');
    expect(html).toContain('Theme generator (OKLCH)');
    expect(html).toContain('50');
    expect(html).toContain('950');
    expect(html).toMatch(/\d+\.\d\d:1/); // the ratio column
  });
});
