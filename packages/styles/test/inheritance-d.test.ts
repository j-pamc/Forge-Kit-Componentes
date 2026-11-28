/**
 * T402D — batch D of the Tier 3 inheriting-token conversion.
 * For every CSS file in this batch, the library must never declare a public
 * `--fkc-<name>-*` token on one of its own selectors; it only reads it with a
 * private (`--_*`) fallback. Comment snippets document the contract and are
 * stripped before inspection, so only real declarations are checked.
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — ESM script with no own types
import { buildComponents } from '../scripts/build.mjs';

type Rule = { selector: string; body: string };

const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');

const parseRules = (css: string): Rule[] => {
  const active = stripComments(css);
  const rules: Rule[] = [];
  for (const match of active.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    rules.push({ selector: match[1]!.trim(), body: match[2]! });
  }
  return rules;
};

const names = [
  'slider',
  'spacer',
  'sparkline',
  'spinner',
  'split-button',
  'stepper',
  'tags-input',
  'theme-switcher',
  'time-picker',
  'timeline',
  'toast',
  'toggler',
  'toolbar',
  'transfer-list',
  'tree-table',
  'tree',
  'virtual-list',
  'workspace-tabs'
] as const;
type Name = (typeof names)[number];

describe('T402D — batch D public component tokens inherit from an ancestor', () => {
  const entries = buildComponents() as Record<Name, string | undefined>;

  for (const name of names) {
    it(`${name}: never declares its public tokens on its own selectors`, () => {
      const css = entries[name];
      expect(css, `missing component entry ${name}`).toBeTruthy();
      const isOwn = new RegExp(`\\.fkc-${name}(?![a-z0-9-])`);
      const declaresPublic = new RegExp(`--fkc-${name}-[a-z0-9-]+\\s*:`);
      const offenders = parseRules(css!)
        .filter((rule) => isOwn.test(rule.selector))
        .filter((rule) => declaresPublic.test(rule.body))
        .map((rule) => rule.selector);
      expect(offenders).toEqual([]);
    });

    it(`${name}: reads a public token with a private fallback`, () => {
      const css = entries[name];
      expect(css, `missing component entry ${name}`).toBeTruthy();
      const inheritingRead = new RegExp(
        `var\\(--fkc-${name}-[a-z0-9-]+,\\s*var\\(--_[a-z0-9-]+\\)`
      );
      expect(stripComments(css!), `missing an inheriting read for ${name}`).toMatch(
        inheritingRead
      );
    });
  }
});
