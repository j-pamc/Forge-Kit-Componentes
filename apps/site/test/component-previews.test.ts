import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const site = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(site, file), 'utf8');
const kebab = (name: string) =>
  name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase();

const catalog = read('lib/catalog.ts');
const groups = catalog.slice(catalog.indexOf('export const componentGroups'), catalog.indexOf('import redirectsData'));
const names = [...groups.matchAll(/items:\s*\[([^\]]+)\]/g)].flatMap((m) =>
  [...(m[1] ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1] ?? '')
);

/** WSd: a component page must not pull in every other component's preview. */
describe('per-component preview registry', () => {
  const registry = read('components/component-preview.tsx');

  it('maps every catalog component to its own dynamic chunk', () => {
    for (const name of names) {
      expect(registry).toContain(`dynamic(() => import('./previews/${kebab(name)}'), { loading: PreviewLoading })`);
      expect(registry).toContain(`${name}: ${name}Preview,`);
      expect(existsSync(path.join(site, 'components', 'previews', `${kebab(name)}.tsx`))).toBe(true);
    }
  });

  it('maps the hand-made mode previews to their own chunks', () => {
    for (const kind of ['menu-click', 'menu-context', 'checkbox-group', 'radio', 'flow-editor', 'button-group', 'split-button', 'close-button', 'toggler', 'avatar-group', 'collapse']) {
      expect(registry).toContain(`import('./previews/modes/${kind}')`);
      expect(existsSync(path.join(site, 'components', 'previews', 'modes', `${kind}.tsx`))).toBe(true);
    }
  });

  it('shows a library skeleton while a preview chunk loads', () => {
    expect(registry).toContain("import { Skeleton } from '@forgekc/react';");
    expect(registry).toContain('<Skeleton variant="text" />');
  });

  it('keeps preview modules free of the whole-library lookup', () => {
    const modules = [
      ...names.map((name) => `components/previews/${kebab(name)}.tsx`),
      ...['menu-click', 'menu-context', 'checkbox-group', 'radio', 'flow-editor', 'button-group', 'split-button', 'close-button', 'toggler', 'avatar-group', 'collapse'].map((kind) => `components/previews/modes/${kind}.tsx`)
    ];
    for (const file of modules) expect(read(file)).not.toContain("lib/all-components");
  });

  it('keeps shared demo data in small modules', () => {
    for (const file of ['menus', 'navigation', 'options', 'gantt']) {
      expect(existsSync(path.join(site, 'components', 'previews', 'data', `${file}.ts`))).toBe(true);
    }
    expect(read('components/previews/gantt.tsx')).toContain("from './data/gantt'");
  });
});
