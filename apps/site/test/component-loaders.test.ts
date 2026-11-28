import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { componentNames } from '../lib/catalog';
import { componentLoaders } from '../lib/component-loaders';

const site = path.join(__dirname, '..');
const source = readFileSync(path.join(site, 'lib/component-loaders.ts'), 'utf8');

/** T808: a component page must load only the component it documents. */
describe('component loaders', () => {
  it('has exactly one loader per catalog name', () => {
    expect([...Object.keys(componentLoaders)].sort()).toEqual([...componentNames].sort());
    for (const name of componentNames) expect(typeof componentLoaders[name]).toBe('function');
  });

  it('imports the single dist file that defines each component', () => {
    for (const name of componentNames) {
      expect(source).toContain(`import('@forgekc/react/components/${name}')`);
      expect(existsSync(path.join(site, '../../packages/react/dist', `${name}.js`))).toBe(true);
    }
  });

  it('never falls back to a barrel import', () => {
    expect(source).not.toContain('import * as');
    expect(source).not.toContain("from '@forgekc/react/charts'");
    expect(source).not.toContain("from '@forgekc/react/planning'");
    expect(source).not.toContain("from '@forgekc/react/diagrams'");
    expect(source).not.toContain("from '@forgekc/react/flow-editor'");
    for (const file of [
      'components/component-examples.tsx',
      'components/component-matrix.tsx',
      'components/previews/fallback.tsx',
      'components/previews/modes/generic.tsx'
    ]) {
      expect(readFileSync(path.join(site, file), 'utf8')).not.toContain('lib/all-components');
    }
  });
});
