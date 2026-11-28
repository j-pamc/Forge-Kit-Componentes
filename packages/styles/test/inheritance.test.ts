/**
 * T401 (TK1 + TK2) — Tier 3 tokens inherit from an ancestor.
 * A public token is read with a private (--_*) fallback; the library never
 * declares it on the component, so an ancestor or inline value wins in every
 * variant. Comments in the component CSS document the contract — they are
 * stripped here so only real declarations are inspected.
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — ESM script with no own types
import { buildCss } from '../scripts/build.mjs';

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
  'button',
  'badge',
  'card',
  'input',
  'alert',
  'avatar',
  'chip',
  'select',
  'textarea',
  'checkbox',
  'switch',
  'tabs',
  'accordion',
  'dialog',
  'popover',
  'tooltip'
] as const;
type Name = (typeof names)[number];

/** Inheriting reads per component, including state/portaled reads where relevant. */
const inheritedReads: Record<Name, string[]> = {
  button: [
    'background: var(--fkc-button-bg, var(--_bg))',
    'color: var(--fkc-button-fg, var(--_fg))',
    'background: var(--fkc-button-bg-hover, var(--_bg-hover))',
    'background: var(--fkc-button-bg-active, var(--_bg-active))',
    'color: var(--fkc-button-fg-active, var(--_fg-active))'
  ],
  badge: [
    'background: var(--fkc-badge-bg, var(--_bg))',
    'color: var(--fkc-badge-fg, var(--_fg))',
    'block-size: var(--fkc-badge-min-h, var(--_min-h))'
  ],
  card: [
    'background: var(--fkc-card-bg, var(--_bg))',
    'color: var(--fkc-card-fg, var(--_fg))',
    'gap: var(--fkc-card-gap, var(--_gap))',
    'border: var(--fkc-card-border, var(--_border))',
    'box-shadow: var(--fkc-card-shadow, var(--_shadow))'
  ],
  input: [
    'background: var(--fkc-input-bg, var(--_bg))',
    'color: var(--fkc-input-fg, var(--_fg))',
    'border-color: var(--fkc-input-border-color-invalid, var(--_border-color-invalid))',
    'color: var(--fkc-input-placeholder-fg, var(--_placeholder-fg))'
  ],
  alert: [
    'background: var(--fkc-alert-bg, var(--_bg))',
    'color: var(--fkc-alert-fg, var(--_fg))',
    'border: 1px solid var(--fkc-alert-border-color, var(--_border-color))'
  ],
  avatar: [
    'inline-size: var(--fkc-avatar-size, var(--_size))',
    'background: var(--fkc-avatar-bg, var(--_bg))',
    'color: var(--fkc-avatar-fg, var(--_fg))'
  ],
  chip: [
    'background: var(--fkc-chip-bg, var(--_bg))',
    'color: var(--fkc-chip-fg, var(--_fg))',
    'gap: var(--fkc-chip-gap, var(--_gap))'
  ],
  select: [
    'color: var(--fkc-select-fg, var(--_fg))',
    'background: var(--fkc-select-bg, var(--_bg))',
    /* the portaled list carries its own private sizing defaults */
    'max-block-size: var(--fkc-select-list-max-h, var(--_list-max-h))'
  ],
  textarea: [
    'background: var(--fkc-textarea-bg, var(--_bg))',
    'color: var(--fkc-textarea-fg, var(--_fg))',
    'border-color: var(--fkc-textarea-border-color-invalid, var(--_border-color-invalid))'
  ],
  checkbox: [
    'background: var(--fkc-checkbox-bg, var(--_bg))',
    'color: var(--fkc-checkbox-fg, var(--_fg))',
    'background: var(--fkc-checkbox-checked-bg, var(--_checked-bg))'
  ],
  switch: [
    'background: var(--fkc-switch-bg, var(--_bg))',
    'background: var(--fkc-switch-bg-on, var(--_bg-on))',
    'color: var(--fkc-switch-fg, var(--_fg))'
  ],
  tabs: [
    'background: var(--fkc-tabs-bg, var(--_bg))',
    'color: var(--fkc-tabs-fg, var(--_fg))',
    'color: var(--fkc-tabs-fg, var(--_fg-tab-active))'
  ],
  accordion: [
    'background: var(--fkc-accordion-bg, var(--_bg))',
    'gap: var(--fkc-accordion-gap, var(--_gap))',
    'color: var(--fkc-accordion-fg, var(--_fg-trigger))'
  ],
  dialog: [
    'background: var(--fkc-dialog-bg, var(--_bg))',
    'color: var(--fkc-dialog-fg, var(--_fg))',
    'max-inline-size: var(--fkc-dialog-max-w, var(--_max-w))'
  ],
  popover: [
    'background: var(--fkc-popover-bg, var(--_bg))',
    'color: var(--fkc-popover-fg, var(--_fg))',
    'box-shadow: var(--fkc-popover-shadow, var(--_shadow))'
  ],
  tooltip: [
    'background: var(--fkc-tooltip-bg, var(--_bg))',
    'color: var(--fkc-tooltip-fg, var(--_fg))',
    'max-inline-size: var(--fkc-tooltip-max-w, var(--_max-w))'
  ]
};

describe('T401 — public component tokens inherit from an ancestor', () => {
  const bundle = buildCss();
  const rules = parseRules(bundle);

  for (const name of names) {
    it(`${name}: never declares its public tokens on its own selectors`, () => {
      const isOwn = new RegExp(`\\.fkc-${name}(?![a-z0-9-])`);
      const declaresPublic = new RegExp(`--fkc-${name}-[a-z0-9-]+\\s*:`);
      const offenders = rules
        .filter((rule) => isOwn.test(rule.selector))
        .filter((rule) => declaresPublic.test(rule.body))
        .map((rule) => rule.selector);
      expect(offenders).toEqual([]);
    });

    it(`${name}: reads public tokens with private fallbacks and private defaults`, () => {
      for (const read of inheritedReads[name]) {
        expect(bundle, `missing "${read}"`).toContain(read);
      }
      const base = rules.find((rule) => rule.selector === `.fkc-${name}`);
      expect(base, `missing base rule .fkc-${name}`).toBeTruthy();
      expect(base!.body).toMatch(/--_[a-z0-9-]+\s*:/);
      expect(base!.body).not.toMatch(/--fkc-[a-z0-9-]+\s*:/);
    });
  }
});
