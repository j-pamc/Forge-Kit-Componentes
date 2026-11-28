import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { componentCount } from '../lib/catalog';
import { locales, texts } from '../lib/locales';

const landing = readFileSync(path.join(__dirname, '..', 'components', 'landing.tsx'), 'utf8');

describe('Forja landing', () => {
  it('has one h1 and imports its own stylesheet', () => {
    expect(landing.match(/<Heading level=\{1\}/g)).toEqual(['<Heading level={1}']);
    expect(landing).toContain("import '../app/landing.css'");
  });

  it('loads the heavy live demos lazily', () => {
    for (const demo of ['hero', 'showcase']) {
      expect(landing, demo).toContain(`import('./landing-${demo}')`);
    }
    expect(landing.match(/ssr: false/g)).toHaveLength(2);
  });

  it('shows only the component count, never internal measurements', () => {
    expect(landing).toContain('componentCount');
    expect(landing).not.toMatch(/stats\.|messagePack|bundle|e2e|unit tests/);
    expect(componentCount).toBeGreaterThan(0);
  });

  it('ships the same live sections in both locales', () => {
    for (const locale of locales) {
      const landingTexts = texts[locale].landing;
      expect(landingTexts.showcase.tabs, locale).toHaveLength(4);
      expect(landingTexts.strip.items, locale).toHaveLength(3);
      expect(landingTexts.principles.items, locale).toHaveLength(4);
      expect(landingTexts.quickstart.steps, locale).toHaveLength(3);
      expect(landingTexts.quickstart.steps[2]!.code, locale).toContain('<Button');
      expect(landingTexts.demo.flow.ship, locale).toBeTruthy();
    }
  });
});
