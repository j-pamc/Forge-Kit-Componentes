/**
 * R8: form pages must demonstrate the error state in the configuration matrix.
 * The generator reads `error: boolean | string`, so this also guards that union handling.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import api from '../lib/api.generated.json';
import { apiOf } from '../lib/api';

type MatrixGroup = { group: string; values: Array<{ label: string }> };
type ComponentApi = {
  matrix?: MatrixGroup[];
  spec?: { a11y?: string[] };
  props?: Array<{ name: string }>;
};

type Example = { name: string; args?: Record<string, unknown> };

const examples = JSON.parse(
  readFileSync(path.join(__dirname, '../../../spec/examples.json'), 'utf8')
) as Record<string, Example[] | unknown>;

const components = ((api as { components?: Record<string, ComponentApi> }).components ??
  (api as unknown as Record<string, ComponentApi>)) as Record<string, ComponentApi>;

const formComponents = [
  'Input',
  'Select',
  'Checkbox',
  'Switch',
  'Slider',
  'NumberInput',
  'OTPInput',
  'TagsInput',
  'DatePicker'
];

describe('component pages carry accessibility notes', () => {
  it('no page has an empty a11y section', () => {
    const empty = Object.entries(components)
      .filter(([, api]) => Array.isArray(api.spec?.a11y) && api.spec.a11y.length === 0)
      .map(([name]) => name);
    expect(empty).toEqual([]);
  });

  it('prose-only a11y sections are split into readable items', () => {
    expect((components.Slider?.spec?.a11y ?? []).length).toBeGreaterThan(1);
  });

  it('Toast documents the provider API instead of an empty table', async () => {
    const toast = await apiOf('Toast');
    expect((toast?.props ?? []).length).toBeGreaterThan(0);
  });

  it('reads props from the TypeScript types, not a regex', () => {
    expect(components.Button?.props?.some((prop) => prop.name === 'unstyled')).toBe(true);
    expect(components.Input?.props?.some((prop) => prop.name === 'placeholder')).toBe(true);
    expect(components.Form?.props?.some((prop) => prop.name === 'onReset')).toBe(true);
  });

  it('every example targets a real contract and only declared props', () => {
    const problems: string[] = [];
    for (const [name, list] of Object.entries(examples)) {
      if (name.startsWith('$') || !Array.isArray(list)) continue;
      const entry = components[name];
      if (!entry) {
        problems.push(`${name}: no component contract`);
        continue;
      }
      const known = new Set((entry.props ?? []).map((prop) => prop.name));
      for (const example of list as Example[]) {
        for (const arg of Object.keys(example.args ?? {})) {
          if (arg === 'children' || arg.startsWith('data-') || arg.startsWith('aria-')) continue;
          if (!known.has(arg)) problems.push(`${name}/${example.name}: unknown prop "${arg}"`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});

describe('form pages demonstrate the error state', () => {
  for (const name of formComponents) {
    it(`${name} lists Error under States`, () => {
      const states = (components[name]?.matrix ?? []).find((group) => group.group === 'States');
      expect(states?.values.some((value) => value.label === 'Error')).toBe(true);
    });
  }
});
