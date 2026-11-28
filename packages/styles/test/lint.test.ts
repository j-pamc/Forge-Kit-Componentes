/**
 * Spec tests — style lint (T1.3)
 * Rules:
 *   1. Only logical CSS properties (no physical left/right) — RTL always on
 *   2. No literal colors outside custom properties — everything comes from tokens
 *   3. No external url() and no @import (zero third-party assets)
 *   4. Component code (packages/<pkg>/src) with no loose visible text — it comes from texts
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — untyped lint module (plain ESM script)
import { lintCss, lintTsx, lintRepo } from '../scripts/lint.mjs';

// Storybook stories are documentation fixtures: the visible-text rule covers component code only.
const problems = (css: string) => lintCss(css);

describe('T1.3 — logical properties (RTL)', () => {
  it('accepts logical properties', () => {
    expect(
      problems('.a { margin-inline: 1rem; padding-inline-start: .5rem; inset-inline-end: 0; text-align: start; }')
    ).toEqual([]);
  });

  it('rejects physical left/right and margin/padding/border variants', () => {
    expect(problems('.a { left: 0; }').join()).toMatch(/left/);
    expect(problems('.a { margin-left: 1rem; }').join()).toMatch(/margin-left/);
    expect(problems('.a { padding-right: 1rem; }').join()).toMatch(/padding-right/);
    expect(problems('.a { border-left-color: red; }').join()).toMatch(/border-left-color/);
    expect(problems('.a { border-top-left-radius: 4px; }').join()).toMatch(/radius/);
    expect(problems('.a { inset-inline-start: 0; }')).toEqual([]); // logical, OK
  });

  it('rejects directional values (float, text-align)', () => {
    expect(problems('.a { float: left; }').join()).toMatch(/float/);
    expect(problems('.a { text-align: right; }').join()).toMatch(/text-align/);
  });

  it('accepts non-directional physical properties (top, bottom, symmetric border-radius)', () => {
    expect(problems('.a { top: 0; border-radius: 8px; border-bottom: 1px solid; }')).toEqual([]);
  });
});

describe('T1.3 — literal colors', () => {
  it('rejects hex/rgb/hsl and named colors in style properties', () => {
    expect(problems('.a { color: #ff0000; }').join()).toMatch(/literal color/);
    expect(problems('.a { background: rgb(0 0 0 / .5); }').join()).toMatch(/literal color/);
    expect(problems('.a { outline-color: hsl(0 0% 0%); }').join()).toMatch(/literal color/);
    expect(problems('.a { color: red; }').join()).toMatch(/literal color/);
    expect(problems('.a { background-color: #fff; border-color: blue; }').length).toBe(2);
  });

  it('accepts colors inside custom properties (--fkc-*) — that is how tokens are defined', () => {
    expect(problems('.a { --fkc-x: #ff0000; }')).toEqual([]);
    expect(problems(':root { --fkc-color-bg: #fff; }')).toEqual([]);
  });

  it('accepts values via var(--fkc-*) and forced-colors named colors', () => {
    expect(problems('.a { color: var(--fkc-color-text); }')).toEqual([]);
    expect(problems('.a { border: 1px solid ButtonText; outline: 2px solid Highlight; }')).toEqual([]);
  });
});

describe('T1.3 — external assets', () => {
  it('rejects external url() and @import', () => {
    expect(problems('.a { background: url("https://x/y.png"); }').join()).toMatch(/url/);
    expect(problems('@import url(base.css); .a { color: var(--fkc-color-text); }').join()).toMatch(/@import/);
  });
});

describe('T1.3 — visible text in components', () => {
  it('rejects literal JSX text in packages/*/src (it comes from texts)', () => {
    expect(lintTsx('export const B = () => <button>Save</button>;').join()).toMatch(/visible text/);
  });

  it('accepts dynamic text/interpolation', () => {
    expect(lintTsx('export const B = () => <button>{label}</button>;')).toEqual([]);
    expect(lintTsx('export const B = () => <button aria-label={t("button.loading")} />;')).toEqual([]);
  });
});

describe('T1.3 — real repository', () => {
  it('packages/*/src and apps/*/app are compliant (0 problems)', () => {
    const found = lintRepo() as Array<{ file: string; message: string }>;
    expect(found.map((p) => `${p.file}: ${p.message}`)).toEqual([]);
  });
});
