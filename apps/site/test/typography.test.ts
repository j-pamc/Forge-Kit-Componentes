import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { page } from '../lib/docs-pages/typography';

const root = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const TEXT_TOKENS = [
  '--fkc-text-xs',
  '--fkc-text-sm',
  '--fkc-text-md',
  '--fkc-text-lg',
  '--fkc-text-xl',
  '--fkc-text-2xl',
  '--fkc-text-3xl',
  '--fkc-text-4xl'
];

const COLORS = ['default', 'muted', 'disabled', 'primary', 'success', 'warning', 'danger', 'info'];

describe('Typography guide', () => {
  it('replaces the wall of text with short, plain explanations', () => {
    const text = JSON.stringify(page);
    expect(text).not.toMatch(/packages\/|\.tsx|\.css|spec\/|docs\/|data-fkc/);
    for (const section of page.sections) expect(section.body).toBeTruthy();
    expect(page.sections.map((section) => section.id)).toContain('scale');
  });

  it('keeps the heading order rules', () => {
    const rules = page.sections.find((section) => section.id === 'heading-order');
    expect(rules?.bullets).toEqual([
      'One h1 per page; start sections at h2 and nest from there.',
      'Do not skip levels: an h2 may contain an h3, not an h4.',
      'size changes appearance only; the element still exposes its level to assistive technology.',
      'The default scale is h1 4xl, h2 3xl, h3 2xl, h4 xl, h5 lg and h6 md.'
    ]);
  });

  it('ships live TSX for Code, Kbd and Link', () => {
    for (const id of ['code', 'kbd', 'links']) {
      expect(page.sections.find((section) => section.id === id)?.code).toBeTruthy();
    }
    expect(page.sections.find((section) => section.id === 'code')?.code).toContain('<Code>');
    expect(page.sections.find((section) => section.id === 'kbd')?.code).toContain('<Kbd');
    expect(page.sections.find((section) => section.id === 'links')?.code).toContain('<Link');
  });
});

describe('Typography scale component', () => {
  const source = read('components/typography-scale.tsx');

  it('measures every size in the browser, including heading defaults', () => {
    for (const token of TEXT_TOKENS) expect(source).toContain(token);
    expect(source).toContain('getComputedStyle');
    expect(source).toContain('data-mode');
    expect(source).toContain('line-height');
    expect(source).toMatch(/h1[\s\S]*h2[\s\S]*h3[\s\S]*h4[\s\S]*h5[\s\S]*h6/);
  });

  it('uses the library primitives for every sample', () => {
    for (const name of ['<Text', '<Heading', '<Code', '<Kbd', '<Link']) expect(source).toContain(name);
    // The page owns the only h1; the samples stay nested inside its sections.
    expect(source).not.toContain('level={1}');
    for (const color of COLORS) expect(source).toContain(color === 'default' ? 'color={color}' : `${color}'`);
  });

  it('is mounted for this page only', () => {
    const docsPage = read('components/docs-page.tsx');
    expect(docsPage).toContain("from './typography-scale'");
    expect(docsPage).toMatch(/typography:\s*\{[\s\S]*?scale: TypographyScale[\s\S]*?code: TypographyCode[\s\S]*?kbd: TypographyKbd[\s\S]*?links: TypographyLinks/);
  });

  it('styles only its own classes with tokens, and stacks rows on small screens', () => {
    const css = read('app/globals.css');
    const start = css.indexOf('/* Typography page:');
    expect(start).toBeGreaterThan(-1);
    const rules = css.slice(start);
    expect(rules).toContain('.site-type__row');
    expect(rules).toMatch(/@media \(max-width: 40rem\)/);
    expect(rules).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsl\(/);
    expect(rules).not.toMatch(/\bmargin-left\s*:|\bpadding-right\s*:/);
  });
});
