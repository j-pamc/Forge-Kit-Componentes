/**
 * Spec tests — tokens (T2.1, T2.8, T2.9)
 *
 * These tests are the executable specification of the tokens:
 *  - Tier 1 primitives and Tier 2 semantics (DTCG)
 *  - Name grammar
 *  - fkc.tokens CSS layer
 *  - WCAG 2.2 AA contrast on fg/bg pairs (light and dark mode)
 *  - Generation determinism (T2.2)
 *
 * Cycle: spec → test (this file) → implementation (src/tokens.json + scripts/build.mjs)
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
// @ts-expect-error — ESM script with no own types (T3.2 generates types later)
import { generateCss, generateTs, flatten, resolveToken, contrast } from '../scripts/build.mjs';
// @ts-expect-error — ESM module without its own types
import { CONTRAST_PAIRS } from '../scripts/pairs.mjs';

type Leaf = { path: string[]; value: unknown; type?: string };

const root = path.dirname(fileURLToPath(import.meta.url));
const tokensPath = path.join(root, '..', 'src', 'tokens.json');

function loadDoc() {
  expect(existsSync(tokensPath), 'src/tokens.json must exist (T2.1)').toBe(true);
  return JSON.parse(readFileSync(tokensPath, 'utf8'));
}

/** [foreground, background, minRatio, mode] pair evaluated against the resolved doc. */
function checkPair(
  doc: unknown,
  mode: 'light' | 'dark' | 'highContrastLight' | 'highContrastDark',
  fg: string,
  bg: string,
  min: number
) {
  const f = resolveToken(doc, ['semantic', mode, 'color', fg]);
  const b = resolveToken(doc, ['semantic', mode, 'color', bg]);
  const c = contrast(f, b);
  return { name: `${mode}: ${fg} over ${bg}`, ratio: c, min };
}

describe('T2.1 — tokens.json (DTCG)', () => {
  it('has Tier 1 (color.*) and Tier 2 (semantic.light/dark)', () => {
    const doc = loadDoc();
    expect(doc.color).toBeTruthy();
    expect(doc.semantic?.light).toBeTruthy();
    expect(doc.semantic?.dark).toBeTruthy();
  });

  it('every leaf token has $value and $type', () => {
    const doc = loadDoc();
    const leaves = flatten(doc);
    expect(leaves.length).toBeGreaterThan(50);
    for (const t of leaves) {
      expect(t.value, `missing value: ${t.path.join('.')}`).toBeDefined();
      expect(t.type, `missing $type: ${t.path.join('.')}`).toBeTruthy();
    }
  });

  it('the brand scale covers 50 to 950', () => {
    const doc = loadDoc();
    const steps = Object.keys(doc.color.brand);
    for (const s of ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']) {
      expect(steps, `missing step ${s}`).toContain(s);
    }
  });
});

describe('T2.9 — name grammar', () => {
  it('primitives use --fkc-p-<group>-<step>', () => {
    const doc = loadDoc();
    const prims = flatten(doc, ['color']).filter((t: Leaf) => t.path[0] === 'color');
    expect(prims.length).toBeGreaterThan(30);
    for (const t of prims) {
      const cssName = `--fkc-p-${t.path.slice(1).join('-')}`;
      expect(cssName).toMatch(/^--fkc-p-[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('semantics use --fkc-color-<name> (kebab-case, no duplicated abbreviations)', () => {
    const doc = loadDoc();
    const sem = flatten(doc, ['semantic', 'light', 'color']);
    expect(sem.length).toBeGreaterThanOrEqual(30);
    for (const t of sem) {
      const cssName = `--fkc-color-${t.path.slice(3).join('-')}`;
      expect(cssName).toMatch(/^--fkc-color-[a-z0-9]+(-[a-z0-9]+)*$/);
      // no double dashes inside the name (after the --fkc-color- prefix)
      expect(cssName.slice('--fkc-color-'.length)).not.toContain('--');
    }
  });

  it('Tier 2 references Tier 1 (never loose hex values in the semantics)', () => {
    const doc = loadDoc();
    const sem = flatten(doc, ['semantic', 'light', 'color']);
    const withOwnHex = sem.filter((t: Leaf) => /^#[0-9a-f]{3,8}$/i.test(String(t.value)));
    expect(withOwnHex.map((t: Leaf) => t.path.join('.'))).toEqual([]);
  });
});

describe('T2.2 — CSS generation', () => {
  it('the CSS is inside @layer fkc.tokens', () => {
    const css = generateCss(loadDoc());
    expect(css).toContain('@layer fkc.tokens');
  });

  it('light mode: primary resolves to step 400 with dark on-primary (AA contrast)', () => {
    const css = generateCss(loadDoc());
    expect(css).toMatch(/--fkc-color-primary:\s*var\(--fkc-p-brand-400\)/);
    expect(css).toMatch(/--fkc-color-on-primary:\s*var\(--fkc-p-neutral-900\)/);
  });

  it('dark mode: data-mode="dark" block + prefers-color-scheme mirror', () => {
    const css = generateCss(loadDoc());
    expect(css).toContain(':root[data-mode="dark"]');
    expect(css).toMatch(/--fkc-color-primary:\s*var\(--fkc-p-brand-400\)/);
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(':root:not([data-mode])');
  });

  it('generation is deterministic (identical rebuild)', () => {
    const doc = loadDoc();
    expect(generateCss(doc)).toBe(generateCss(doc));
    expect(generateTs(doc)).toBe(generateTs(doc));
  });

  it('the TS exports both modes with resolved values', () => {
    const ts = generateTs(loadDoc());
    expect(ts).toContain('export const light');
    expect(ts).toContain('export const dark');
    expect(ts).toMatch(/primary:\s*['"]#F68223['"]/); // brand-400 in light
    expect(ts).toMatch(/primary:\s*['"]#F68223['"]/); // brand-400 in dark
  });
});

describe('T2.1b — static tokens (Tier 2: space, radius, typography, motion, z)', () => {
  const doc = () => loadDoc();

  it('space, radius, control, hit-target and z-index scales with the spec values', () => {
    const d = doc();
    expect(resolveToken(d, ['space', '0'])).toBe('0');
    expect(resolveToken(d, ['space', '4'])).toBe('1rem');
    expect(resolveToken(d, ['space', '16'])).toBe('4rem');
    expect(resolveToken(d, ['radius', 'base'])).toBe('.375rem');
    expect(resolveToken(d, ['radius', 'sm'])).toBe('.25rem');
    expect(resolveToken(d, ['radius', 'md'])).toContain('var(--fkc-radius-base)');
    expect(resolveToken(d, ['radius', 'full'])).toBe('9999px');
    expect(resolveToken(d, ['control', 'h-md'])).toBe('2.5rem');
    expect(resolveToken(d, ['hit', 'min'])).toBe('1.5rem'); // WCAG 2.5.8: 24px
    expect(resolveToken(d, ['z', 'toast'])).toBe('1400');
    expect(resolveToken(d, ['duration', 'fast'])).toBe('140ms');
    expect(resolveToken(d, ['weight', 'regular'])).toBe('400');
  });

  it('brand font — Instrument Sans first, no external asset in the token value', () => {
    const sans = String(resolveToken(doc(), ['font', 'sans']));
    expect(sans.startsWith("'Instrument Sans'")).toBe(true);
    expect(sans).toContain('ui-sans-serif');
    expect(sans).not.toMatch(/url\(|@font-face|Inter|JetBrains/i);
    const mono = String(resolveToken(doc(), ['font', 'mono']));
    expect(mono.startsWith('ui-monospace')).toBe(true);
  });

  it('the CSS emits the statics plus the density, pointer and reduced-motion adjustments', () => {
    const css = generateCss(doc());
    expect(css).toContain('--fkc-space-4: 1rem');
    expect(css).toContain('--fkc-radius-base: .375rem');
    expect(css).toContain('--fkc-hit-min: 1.5rem');
    expect(css).toContain('--fkc-z-toast: 1400');
    // conditional adjustments inside the tokens layer
    expect(css).toContain(':root[data-density="compact"]');
    expect(css).toMatch(/@media \(pointer:\s*coarse\)/);
    expect(css).toMatch(/--fkc-hit-min:\s*2\.75rem/);
    expect(css).toMatch(/@media \(prefers-reduced-motion:\s*reduce\)/);
    expect(css).toMatch(/--fkc-duration-fast:\s*1ms/);
  });

  it('dark mode overrides --fkc-shadow-md', () => {
    const css = generateCss(doc());
    const darkIdx = css.indexOf(':root[data-mode="dark"]');
    expect(darkIdx).toBeGreaterThan(-1);
    const darkBlock = css.slice(darkIdx, css.indexOf('}', darkIdx));
    expect(darkBlock).toMatch(/--fkc-shadow-md:\s*0 4px 10px rgb\(0 0 0 \/ \.45\), 0 1px 3px rgb\(0 0 0 \/ \.35\)/);
  });

  it('the TS exports the statics as a flat map', () => {
    const ts = generateTs(doc());
    expect(ts).toContain('export const statics');
    expect(ts).toMatch(/"space-4":\s*"1rem"/);
    expect(ts).toMatch(/"radius-base":\s*"\.375rem"/);
  });
});

describe('T2.8 — WCAG contrast (AA: 4.5:1 text; 3:1 boundaries)', () => {
  type ContrastPair = [mode: 'light' | 'dark', fg: string, bg: string, min: number];
  const pairs = CONTRAST_PAIRS as ContrastPair[];

  it('light mode', () => {
    const doc = loadDoc();
    const lightPairs = pairs
      .filter(([mode]) => mode === 'light')
      .map(([mode, fg, bg, min]) => checkPair(doc, mode, fg, bg, min));
    expect(lightPairs.length).toBeGreaterThanOrEqual(16);
    for (const p of lightPairs) {
      expect(p.ratio, `${p.name} = ${p.ratio.toFixed(2)}:1 (min ${p.min}:1)`).toBeGreaterThanOrEqual(p.min);
    }
  });

  it('dark mode (light + semantic.dark overrides)', () => {
    const doc = loadDoc();
    const darkPairs = pairs
      .filter(([mode]) => mode === 'dark')
      .map(([mode, fg, bg, min]) => checkPair(doc, mode, fg, bg, min));
    expect(darkPairs.length).toBeGreaterThanOrEqual(14);
    for (const p of darkPairs) {
      expect(p.ratio, `${p.name} = ${p.ratio.toFixed(2)}:1 (min ${p.min}:1)`).toBeGreaterThanOrEqual(p.min);
    }
  });
});

describe('T2.5 — high contrast (7:1 text, 3:1 boundaries)', () => {
  const MIN_TEXT = 7;
  const MIN_UI = 3;

  const pairs: Array<[mode: 'highContrastLight' | 'highContrastDark', fg: string, bg: string, min: number]> = [
    ['highContrastLight', 'primary', 'on-primary', MIN_TEXT],
    ['highContrastLight', 'danger', 'on-danger', MIN_TEXT],
    ['highContrastLight', 'success', 'on-success', MIN_TEXT],
    ['highContrastLight', 'warning', 'on-warning', MIN_TEXT],
    ['highContrastLight', 'info', 'on-info', MIN_TEXT],
    ['highContrastLight', 'text', 'bg', MIN_TEXT],
    ['highContrastLight', 'text-muted', 'bg', MIN_TEXT],
    ['highContrastLight', 'link', 'surface', MIN_TEXT],
    ['highContrastLight', 'danger-text', 'danger-subtle', MIN_TEXT],
    ['highContrastLight', 'success-text', 'success-subtle', MIN_TEXT],
    ['highContrastLight', 'warning-text', 'warning-subtle', MIN_TEXT],
    ['highContrastLight', 'info-text', 'info-subtle', MIN_TEXT],
    ['highContrastLight', 'control-border', 'surface', MIN_UI],
    ['highContrastLight', 'focus', 'surface', MIN_UI],
    ['highContrastDark', 'primary', 'on-primary', MIN_TEXT],
    ['highContrastDark', 'danger', 'on-danger', MIN_TEXT],
    ['highContrastDark', 'success', 'on-success', MIN_TEXT],
    ['highContrastDark', 'warning', 'on-warning', MIN_TEXT],
    ['highContrastDark', 'info', 'on-info', MIN_TEXT],
    ['highContrastDark', 'text', 'bg', MIN_TEXT],
    ['highContrastDark', 'text-muted', 'bg', MIN_TEXT],
    ['highContrastDark', 'link', 'surface', MIN_TEXT],
    ['highContrastDark', 'danger-text', 'danger-subtle', MIN_TEXT],
    ['highContrastDark', 'success-text', 'success-subtle', MIN_TEXT],
    ['highContrastDark', 'warning-text', 'warning-subtle', MIN_TEXT],
    ['highContrastDark', 'info-text', 'info-subtle', MIN_TEXT],
    ['highContrastDark', 'control-border', 'surface', MIN_UI],
    ['highContrastDark', 'focus', 'surface', MIN_UI]
  ];

  it('every light and dark high-contrast pair meets its minimum', () => {
    const doc = loadDoc();
    for (const [mode, fg, bg, min] of pairs) {
      const p = checkPair(doc, mode, fg, bg, min);
      expect(p.ratio, `${p.name} = ${p.ratio.toFixed(2)}:1 (min ${p.min}:1)`).toBeGreaterThanOrEqual(p.min);
    }
  });

  it('emits the attribute blocks and the prefers-contrast fallback', () => {
    const css = generateCss(loadDoc());
    expect(css).toContain(':root[data-contrast="high"]');
    expect(css).toContain(':root[data-contrast="high"][data-mode="dark"]');
    expect(css).toContain('[data-theme="high-contrast"]');
    expect(css).toContain('@media (prefers-contrast: more)');
    expect(css).toContain(':root:not([data-contrast])');
    expect(css).toContain(':root:not([data-contrast]):not([data-mode])');
  });
});

describe('T2.7 — density, minimum target and reduced motion', () => {
  it('ships a 24px target and raises it to 44px on coarse pointers', () => {
    const css = generateCss(loadDoc());
    expect(css).toContain('--fkc-hit-min: 1.5rem');
    expect(css).toContain('@media (pointer: coarse)');
    expect(css).toContain('--fkc-hit-min: 2.75rem');
  });

  it('compacts the control heights for data-density="compact"', () => {
    const css = generateCss(loadDoc());
    expect(css).toContain(':root[data-density="compact"]');
    expect(css).toContain('--fkc-control-h-sm: 1.5rem');
    expect(css).toContain('--fkc-control-h-md: 2rem');
    expect(css).toContain('--fkc-control-h-lg: 2.5rem');
  });

  it('collapses every duration under prefers-reduced-motion', () => {
    const css = generateCss(loadDoc());
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    for (const token of ['--fkc-duration-fast: 1ms', '--fkc-duration-normal: 1ms', '--fkc-duration-slow: 1ms']) {
      expect(css).toContain(token);
    }
  });
});
