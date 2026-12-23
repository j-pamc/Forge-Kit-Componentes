import { describe, expect, it } from 'vitest';
import { componentGroups, pagesOfGroup } from '../lib/catalog';
import { docsNav } from '../lib/docs';
import { searchSynonyms } from '../lib/search-synonyms';

describe('search synonyms', () => {
  const targets = new Set([...componentGroups.flatMap((group) => pagesOfGroup(group)), ...docsNav.map((item) => item.slug)]);

  it('only point at pages that exist', () => {
    expect(Object.keys(searchSynonyms).filter((name) => !targets.has(name))).toEqual([]);
  });

  it.each(['modal', 'dropdown', 'combobox', 'spinner', 'textarea', 'calendar', 'dark mode'])('find a page for %s', (word) => {
    expect(Object.values(searchSynonyms).some((words) => words.includes(word))).toBe(true);
  });
});
