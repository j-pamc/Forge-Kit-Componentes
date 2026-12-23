import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** `@forgekc/react/components/*` opens the whole `dist`: every internal module needs its own `null` in `exports`. */
const src = path.resolve(process.cwd(), 'src');
const { exports } = JSON.parse(readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')) as {
  exports: Record<string, unknown>;
};
/** Public modules that are not components. */
const PUBLIC_MODULES = ['confirm', 'context', 'dialog-host', 'provider', 'theme-script', 'useFormField'];
const PUBLIC_COMPONENTS_WITHOUT_CONTRACT = ['FocusScope', 'Portal', 'Radio'];

const entries = readdirSync(src, { withFileTypes: true });
const isModule = (file: string) => /\.tsx?$/.test(file) && !/\.(stories|test|d)\.tsx?$/.test(file);
const closed = (subpath: string) => exports[`./components/${subpath}`] === null;

describe('public subpaths', () => {
  it('open the components and close every internal module', () => {
    const modules = entries.filter((entry) => entry.isFile() && isModule(entry.name)).map((entry) => entry.name.replace(/\.tsx?$/, ''));
    const isPublic = (name: string) =>
      existsSync(path.join(src, name, 'component.json')) || PUBLIC_MODULES.includes(name) || PUBLIC_COMPONENTS_WITHOUT_CONTRACT.includes(name);
    expect(modules.filter((name) => isPublic(name) === closed(name))).toEqual([]);
  });

  it('close the folders behind the components', () => {
    const folders = entries.filter((entry) => entry.isDirectory() && readdirSync(path.join(src, entry.name)).some(isModule));
    expect(folders.map((entry) => entry.name).filter((name) => !closed(`${name}/*`))).toEqual([]);
  });
});
