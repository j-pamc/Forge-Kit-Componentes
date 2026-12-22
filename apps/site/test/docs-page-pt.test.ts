/**
 * TASK-064: every published guide has a Portuguese body, with prose and without
 * the English copy that used to be served under /pt-AO.
 */
import { describe, it, expect } from 'vitest';
import { extraPages } from '../lib/docs-pages';
import { ptPages } from '../lib/docs-pages/pt';
import { docsPage } from '../lib/docs';

const words = (text: string | undefined) =>
  String(text ?? '')
    .split(/\s+/)
    .filter((token) => /[A-Za-z0-9]/.test(token)).length;

const ENGLISH = /\b(the|and|with|this|that|you|your|from|when|where|which)\b/i;

describe('docs pages — pt-AO translation (TASK-064)', () => {
  it('translates every published guide', () => {
    const missing = extraPages.map((page) => page.slug).filter((slug) => !ptPages[slug]);
    expect(missing).toEqual([]);
  });

  it('has Portuguese prose in every section', () => {
    for (const page of extraPages) {
      const translated = ptPages[page.slug]!;
      expect(translated.intro, page.slug).toBeTruthy();
      expect(translated.sections.length, page.slug).toBeGreaterThanOrEqual(3);
      const prose = [
        translated.intro,
        ...translated.sections.flatMap((section) => [
          section.body,
          ...(Array.isArray(section.bullets) ? section.bullets : [])
        ])
      ].join(' ');
      expect(words(prose), page.slug).toBeGreaterThanOrEqual(150);
      expect(ENGLISH.test(prose), `${page.slug}: English body`).toBe(false);
    }
  });

  it('keeps the English code snippets for the same section', () => {
    for (const page of extraPages) {
      const translated = docsPage(page.slug, 'pt-AO')!;
      const english = docsPage(page.slug)!;
      for (const section of translated.sections) {
        const original = english.sections.find((item) => item.id === section.id);
        if (original?.code) expect(section.code, `${page.slug}#${section.id}`).toBe(original.code);
      }
    }
  });
});
