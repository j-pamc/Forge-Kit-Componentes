/**
 * TASK-063: every component page carries real prose from its spec (purpose, behaviour
 * and accessibility), not only a one-line description and a props table.
 */
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';
import content from '../lib/component-content.generated.json';
import { componentDocNames } from '../lib/component-docs';

type Content = {
  purpose: string[];
  behaviour: string[];
  a11y: string[];
  words: number;
  spec: string | null;
};

const entries = content as Record<string, Content>;
const root = path.join(__dirname, '../../..');

describe('component pages — spec content (TASK-063)', () => {
  it('every documented component has generated content', () => {
    const missing = componentDocNames.filter((name) => !entries[name]);
    expect(missing).toEqual([]);
  });

  it('every page has at least 150 words of prose', () => {
    const short = componentDocNames
      .map((name) => [name, entries[name]?.words ?? 0] as const)
      .filter(([, words]) => words < 150);
    expect(short).toEqual([]);
  });

  it('the three sections are present and the spec exists', () => {
    for (const name of componentDocNames) {
      const entry = entries[name]!;
      expect(entry.purpose.length, `${name}: purpose`).toBeGreaterThan(0);
      expect(entry.behaviour.length, `${name}: behaviour`).toBeGreaterThan(0);
      expect(entry.a11y.length, `${name}: a11y`).toBeGreaterThan(0);
      expect(entry.spec, `${name}: spec`).toBeTruthy();
      expect(existsSync(path.join(root, entry.spec!)), `${name}: ${entry.spec}`).toBe(true);
    }
  });
});
