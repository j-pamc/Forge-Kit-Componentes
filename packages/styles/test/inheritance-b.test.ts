/**
 * T402B — inheriting component tokens, batch B.
 *
 * A public token (`--fkc-<name>-*`) is never declared by the library on the
 * component's own selectors: each file reads it with a private (--_*) fallback,
 * while defaults, variants, sizes and states set only private tokens. That way
 * an ancestor (or an inline style) wins in every variant. Comments are stripped
 * so legacy contract snippets in them are not treated as real declarations.
 *
 * Every component in this batch is checked from its own source file, so the
 * assertions are independent of the other CSS files being converted in parallel.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type Rule = { selector: string; body: string };

const here = path.dirname(fileURLToPath(import.meta.url));

const parseRules = (css: string): Rule[] => {
  const active = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: Rule[] = [];
  for (const match of active.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    rules.push({ selector: match[1]!.trim(), body: match[2]! });
  }
  return rules;
};

const names = [
  'empty-state',
  'error-boundary',
  'file-explorer',
  'file-upload',
  'filter-bar',
  'flow-editor',
  'form',
  'galleria',
  'gantt',
  'grid',
  'icon',
  'image-icon',
  'image',
  'inplace-edit',
  'kanban',
  'list-group',
  'logo',
  'masked-input',
  'menu',
  'menubar'
] as const;

describe('T402B — batch B public component tokens inherit from an ancestor', () => {
  for (const name of names) {
    const css = readFileSync(
      path.join(here, '..', 'src', 'components', `${name}.css`),
      'utf8'
    );
    const rules = parseRules(css);

    it(`${name}: never declares its public tokens on its own selectors`, () => {
      // `__parts` and `[data-…]` states are own selectors too; a sibling
      // component such as .fkc-image-icon is not an own selector of .fkc-image.
      const isOwn = new RegExp(`\\.fkc-${name}(?![a-z0-9-])`);
      const declaresPublic = new RegExp(`--fkc-${name}-[a-z0-9-]+\\s*:`);
      const offenders = rules
        .filter((rule) => isOwn.test(rule.selector))
        .filter((rule) => declaresPublic.test(rule.body))
        .map((rule) => rule.selector);
      expect(offenders).toEqual([]);
    });

    it(`${name}: reads public tokens with private fallbacks and private defaults`, () => {
      const inheritingRead = new RegExp(
        `var\\(--fkc-${name}-[a-z0-9-]+,\\s*var\\(--_[a-z0-9-]+\\)`
      );
      expect(css, `missing an inheriting read for --fkc-${name}-*`).toMatch(
        inheritingRead
      );

      const base = rules.find((rule) => rule.selector === `.fkc-${name}`);
      expect(base, `missing base rule .fkc-${name}`).toBeTruthy();
      expect(base!.body).toMatch(/--_[a-z0-9-]+\s*:/);
      expect(base!.body).not.toMatch(
        new RegExp(`--fkc-${name}-[a-z0-9-]+\\s*:`)
      );
    });
  }
});
