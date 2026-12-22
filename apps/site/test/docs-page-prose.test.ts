/**
 * TASK-063: every guide page has at least 150 words of prose (intro + body + bullets),
 * not counting code snippets.
 */
import { describe, it, expect } from 'vitest';
import { extraPages } from '../lib/docs-pages';

const words = (text: string | undefined) =>
  String(text ?? '')
    .split(/\s+/)
    .filter((token) => /[A-Za-z0-9]/.test(token)).length;

describe('docs pages — prose length (TASK-063)', () => {
  it('publishes every page with at least 150 words', () => {
    const short = extraPages
      .map((page) => {
        const prose = [
          page.intro,
          ...page.sections.flatMap((section) => [
            section.body,
            ...(Array.isArray(section.bullets) ? section.bullets : [])
          ])
        ];
        return { slug: page.slug, words: words(prose.join(' ')) };
      })
      .filter((entry) => entry.words < 150);
    expect(short).toEqual([]);
  });
});
