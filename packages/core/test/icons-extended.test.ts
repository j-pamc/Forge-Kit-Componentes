import { describe, expect, it } from 'vitest';
import { icons } from '../src/icons';
import { extendedCategories, extendedIcons, iconCategories } from '../src/icons/extended';

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PATH_DATA = /^M[\dMmLlHhVvCcSsQqTtAaZz.,\s+-]*$/;

describe('extended icon set', () => {
  it('has about 120 icons', () => {
    expect(Object.keys(extendedIcons).length).toBeGreaterThanOrEqual(115);
  });

  it('every path is non-empty and uses only SVG path commands', () => {
    for (const [name, def] of Object.entries(extendedIcons)) {
      expect(def.d.trim().length, name).toBeGreaterThan(0);
      expect(def.d, name).toMatch(PATH_DATA);
    }
  });

  it('every name is kebab-case', () => {
    for (const name of Object.keys(extendedIcons)) expect(name, name).toMatch(KEBAB);
  });

  it('names are unique across the base and extended sets', () => {
    for (const name of Object.keys(extendedIcons)) expect(name in icons, name).toBe(false);
  });

  it('iconCategories covers every extended icon and nothing else', () => {
    expect(Object.keys(iconCategories).sort()).toEqual(Object.keys(extendedIcons).sort());
  });

  it('every category is one of the exported categories', () => {
    for (const [name, category] of Object.entries(iconCategories)) {
      expect(extendedCategories, name).toContain(category);
    }
  });

  it('every category has at least one icon', () => {
    for (const category of extendedCategories) {
      expect(Object.values(iconCategories), category).toContain(category);
    }
  });
});
