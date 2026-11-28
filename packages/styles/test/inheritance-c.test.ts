/**
 * T402C — batch C: public component tokens inherit from an ancestor.
 * A public token is read with a private (--_*) fallback and is never declared by
 * the library on the component's own selectors, so an ancestor or inline value
 * wins in every variant. Comments in the component CSS document the contract —
 * they are stripped here so only real declarations are inspected.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

type Rule = { selector: string; body: string };

const parseRules = (css: string): Rule[] => {
  const active = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: Rule[] = [];
  for (const match of active.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    rules.push({ selector: match[1]!.trim(), body: match[2]! });
  }
  return rules;
};

const names = [
  'multi-select',
  'nav',
  'navbar',
  'notification-center',
  'number-input',
  'otpinput',
  'pagination',
  'password-input',
  'progress',
  'radio-group',
  'rating',
  'resizable',
  'rich-text-editor',
  'scheduler',
  'scroll-area',
  'scrollspy',
  'session-timeout',
  'shortcut-panel',
  'sidebar',
  'skeleton'
] as const;

describe('T402C — batch C public component tokens inherit', () => {
  for (const name of names) {
    const css = readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), 'utf8');
    const rules = parseRules(css);

    it(`${name}: never declares its public tokens on its own selectors`, () => {
      const isOwn = new RegExp(`\\.fkc-${name}(?![a-z0-9-])`);
      const declaresPublic = new RegExp(`--fkc-${name}-[a-z0-9-]+\\s*:`);
      const offenders = rules
        .filter((rule) => isOwn.test(rule.selector))
        .filter((rule) => declaresPublic.test(rule.body))
        .map((rule) => rule.selector);
      expect(offenders).toEqual([]);
    });

    it(`${name}: reads a public token with a private fallback`, () => {
      const read = new RegExp(
        `var\\(--fkc-${name}-[a-z0-9-]+\\s*,\\s*var\\(--_[a-z0-9-]+\\)`
      );
      expect(css, `missing a private-fallback read for --fkc-${name}-*`).toMatch(read);
    });
  }
});
