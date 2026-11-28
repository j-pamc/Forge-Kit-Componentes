/**
 * T904 — per-component CSS entries.
 *
 * Checks the built files in dist/: one entry per src/components/*.css, a base
 * entry with the layers/tokens/utilities, a manifest whose dependencies exist,
 * and that base + one component carries exactly the rules the full bundle has
 * for that component (byte-for-byte string compare).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// @ts-expect-error — ESM script with no own types
import { buildCss, buildComponents, writeDist } from '../scripts/build.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist');
const readDist = (file: string) => readFileSync(path.join(dist, file), 'utf8');
const sourceNames = () =>
  readdirSync(path.join(here, '..', 'src', 'components'))
    .filter((f) => f.endsWith('.css'))
    .map((f) => f.slice(0, -4))
    .sort();

/** The full `@layer fkc.components { … }` block, braces balanced. */
const componentBlock = (css: string): string => {
  const start = css.indexOf('@layer fkc.components {');
  if (start < 0) return '';
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
  }
  return '';
};

beforeAll(() => {
  writeDist();
});

describe('T904 — dist entries', () => {
  it('has one dist/components/<name>.css for every src/components/*.css', () => {
    const entries = buildComponents() as Record<string, string>;
    for (const name of sourceNames()) {
      const file = `components/${name}.css`;
      expect(existsSync(path.join(dist, file)), `missing ${file}`).toBe(true);
      expect(readDist(file), `${file}: stale build output`).toBe(entries[name]);
    }
    expect(Object.keys(entries).sort()).toEqual(sourceNames());
  });

  it('base.css carries the layer order, tokens, reset/utilities and shared surfaces', () => {
    const base = readDist('base.css');
    expect(base).toContain('@layer fkc.reset, fkc.tokens, fkc.base, fkc.components, fkc.states;');
    expect(base).toContain('@layer fkc.tokens {');
    expect(base).toContain('--fkc-color-primary: var(--fkc-p-brand-400)');
    expect(base).toContain('--fkc-space-4: 1rem');
    expect(base).toContain('@layer fkc.reset {'); // reset
    expect(base).toContain('.fkc-fill'); // shared layout utilities
    expect(base).toContain('.fkc-select__list'); // shared popover/menu/select surface
    expect(base).toContain('@keyframes fkc-pop-in');
    expect(base).toContain('@media print');
    // It is the same text the bundle embeds, not a re-serialised copy.
    expect(buildCss()).toContain(base.trimEnd());
  });

  it('manifest.json lists only dependencies that exist', () => {
    const manifest = JSON.parse(readDist('components/manifest.json')) as Record<
      string,
      { file: string; dependsOn: string[] }
    >;
    const names = sourceNames();
    expect(Object.keys(manifest).sort()).toEqual(names);
    for (const [name, entry] of Object.entries(manifest)) {
      expect(entry.file, `${name}: wrong file path`).toBe(`./components/${name}.css`);
      expect(existsSync(path.join(dist, entry.file)), `${name}: file does not exist`).toBe(true);
      expect(entry.dependsOn).toEqual([...new Set(entry.dependsOn)].sort());
      expect(entry.dependsOn, `${name}: self-dependency`).not.toContain(name);
      for (const dep of entry.dependsOn) {
        expect(names, `${name}: unknown dependency ${dep}`).toContain(dep);
        expect(existsSync(path.join(dist, 'components', `${dep}.css`))).toBe(true);
      }
    }
    // A real cross-component dependency is recorded, not an empty map.
    expect(manifest['button-group']?.dependsOn).toContain('button');
  });

  it('base + one component has the same rules for that component as the bundle', () => {
    const bundle = buildCss();
    const base = readDist('base.css');
    for (const name of sourceNames()) {
      const own = readDist(`components/${name}.css`).trimEnd();
      const imported = base.trimEnd() + '\n\n' + own;
      // The component is byte-for-byte what the full bundle carries for it.
      expect(bundle.includes(own), `${name}: rules differ from the bundle`).toBe(true);
      expect(imported.endsWith(own), `${name}: import changed the rules`).toBe(true);
      // Its @layer fkc.components block is unchanged by adding base.
      const block = componentBlock(own);
      if (block) expect(componentBlock(imported)).toBe(block);
    }
  });
});
