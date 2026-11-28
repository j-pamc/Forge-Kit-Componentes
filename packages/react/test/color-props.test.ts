import { describe, expect, it } from 'vitest';
import { colorStyle, contrastRatio, cssColor, parseColor, suggestTextColors } from '../src/color-props';

describe('color props helpers', () => {
  it('accepts a token name, var() or any CSS color', () => {
    expect(cssColor('--brand')).toBe('var(--brand)');
    expect(cssColor('var(--brand)')).toBe('var(--brand)');
    expect(cssColor('#0b5fff')).toBe('#0b5fff');
    expect(cssColor(undefined)).toBeUndefined();
  });

  it('feeds the component tokens and keeps the caller style', () => {
    expect(colorStyle('card', '--fg', '#fff', { margin: 1 })).toEqual({ margin: 1, '--fkc-card-fg': 'var(--fg)', '--fkc-card-bg': '#fff' });
    expect(colorStyle('card', undefined, undefined)).toBeUndefined();
  });

  it('parses hex and rgb()', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('rgb(0, 0, 0)')).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseColor('rgba(10, 20, 30, 0.5)')).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(parseColor('oklch(0.5 0.1 200)')).toBeNull();
  });

  it('computes the WCAG ratio (21:1 black on white, 1:1 equal colors)', () => {
    const black = parseColor('#000')!;
    const white = parseColor('#fff')!;
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5);
    expect(contrastRatio(white, white)).toBeCloseTo(1, 5);
    expect(contrastRatio(parseColor('#fbbf24')!, white)).toBeLessThan(2);
  });

  it('suggests only the theme tokens that pass, best first', () => {
    const theme: Record<string, string> = { '--fkc-color-text': '#111827', '--fkc-color-primary': '#fbbf24', '--fkc-color-text-muted': '#4b5563' };
    const options = suggestTextColors(parseColor('#fff')!, (token) => theme[token] ?? '');
    expect(options.map((o) => o.token)).toEqual(['--fkc-color-text', '--fkc-color-text-muted']);
    expect(options[0]!.ratio).toBeGreaterThan(options[1]!.ratio);
  });
});
