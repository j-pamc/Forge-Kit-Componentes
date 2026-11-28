import { describe, expect, it } from 'vitest';
import { icons, iconAliases, iconNames, resolveIconName } from '../src/icons';

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PATH_DATA = /^M[\dMmLlHhVvCcSsQqTtAaZz.,\s+-]*$/;

describe('core icon set', () => {
  it('keeps the base set at 91 icons', () => {
    expect(iconNames).toHaveLength(91);
  });

  it('every path is non-empty and uses only SVG path commands', () => {
    for (const [name, def] of Object.entries(icons)) {
      expect(def.d.trim().length, name).toBeGreaterThan(0);
      expect(def.d, name).toMatch(PATH_DATA);
    }
  });

  it('every name is kebab-case', () => {
    for (const name of iconNames) expect(name, name).toMatch(KEBAB);
  });

  it('aliases are looked up in icons but never listed as names', () => {
    for (const alias of Object.keys(iconAliases)) {
      expect(alias in icons, alias).toBe(true);
      expect(iconNames as string[], alias).not.toContain(alias);
    }
  });

  it('every alias resolves to a canonical icon and shares its drawing', () => {
    for (const [alias, target] of Object.entries(iconAliases)) {
      expect(resolveIconName(alias)).toBe(target);
      expect(icons[alias as keyof typeof icons]).toBe(icons[target as keyof typeof icons]);
    }
  });

  it('resolveIconName leaves canonical and unknown names unchanged', () => {
    expect(resolveIconName('check')).toBe('check');
    expect(resolveIconName('does-not-exist')).toBe('does-not-exist');
  });

  it('table icons keep their old camelCase names as aliases', () => {
    expect(iconAliases.tableRowAbove).toBe('table-row-above');
    expect(iconAliases.tableDelete).toBe('table-delete');
  });
});
