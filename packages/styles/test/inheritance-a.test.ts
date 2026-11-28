/**
 * T402A — batch A of the Tier 3 token inheritance conversion.
 *
 * For every component CSS file in this batch:
 *   1. after stripping comments, no rule whose selector mentions `.fkc-<name>`
 *      declares a public `--fkc-<name>-*` token — defaults, variants, sizes,
 *      states and parts set only private `--_*` tokens;
 *   2. at least one `var(--fkc-<name>-…, var(--_*))` read exists, so an ancestor
 *      (or an inline `color`/`background` prop) wins while the private default
 *      still applies when the public token is not set.
 *
 * Legacy contract snippets live inside comments; they are stripped here so
 * only declarations that affect the cascade are inspected.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type Rule = { selector: string; body: string };

const here = path.dirname(fileURLToPath(import.meta.url));
const componentsDir = path.join(here, '..', 'src', 'components');

const parseRules = (css: string): Rule[] => {
  const active = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: Rule[] = [];
  for (const match of active.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    rules.push({ selector: match[1]!.trim(), body: match[2]! });
  }
  return rules;
};

const names = [
  'announcement-bar',
  'app-shell',
  'avatar',
  'breadcrumb',
  'button-group',
  'calendar',
  'carousel',
  'charts',
  'checkbox-group',
  'close-button',
  'code',
  'collapse',
  'color-picker',
  'combobox',
  'command',
  'cookie-banner',
  'data-table',
  'date-picker',
  'diagram',
  'divider'
] as const;

type Name = (typeof names)[number];

describe('T402A — batch A component tokens inherit from an ancestor', () => {
  for (const name of names) {
    const css = readFileSync(path.join(componentsDir, `${name}.css`), 'utf8');
    const active = css.replace(/\/\*[\s\S]*?\*\//g, '');

    it(`${name}: never declares its public tokens on its own selectors`, () => {
      const isOwn = new RegExp(`\\.fkc-${name}(?![a-z0-9])`);
      const declaresPublic = new RegExp(`--fkc-${name}-[a-z0-9-]+\\s*:`);
      const offenders = parseRules(css)
        .filter((rule) => isOwn.test(rule.selector))
        .filter((rule) => declaresPublic.test(rule.body))
        .map((rule) => rule.selector);
      expect(offenders).toEqual([]);
    });

    it(`${name}: reads public tokens with private fallbacks`, () => {
      const inheritedRead = new RegExp(
        `var\\(--fkc-${name}-[a-z0-9-]+,\\s*var\\(--_[a-z0-9-]+\\)`
      );
      expect(active, `missing an inheriting read for --fkc-${name}-*`).toMatch(inheritedRead);
    });
  }
});
