import { describe, expect, it } from 'vitest';
import { componentDoc } from '../lib/component-docs';

/** The two pairs people mix up; each page must explain the difference and point to the other. */
const pairs = [
  ['TagsInput', 'Select'],
  ['Select', 'TagsInput'],
  ['Badge', 'Chip'],
  ['Chip', 'Badge']
] as const;

describe('the "When to use" guidance', () => {
  it.each(pairs)('%s compares itself with %s and links to it', (name, other) => {
    const doc = componentDoc(name);
    expect(doc.whenToUse).toBeTruthy();
    expect(doc.comparison?.rows).toHaveLength(3);
    expect(doc.comparison?.rows.every((row) => row.length === 3)).toBe(true);
    expect(doc.comparison?.headers.some((header) => header.includes(other))).toBe(true);
    expect(doc.related).toContain(other);
  });
});
