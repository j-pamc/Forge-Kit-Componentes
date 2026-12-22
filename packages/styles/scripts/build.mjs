/**
 * ForgeKC CSS bundle (T2.3, T2.10) and per-component entries (T904)
 *
 * Order:
 *   1. layer declaration (fkc.reset → fkc.states)
 *   2. generated tokens (@forgekc/tokens/dist/tokens.css, inside fkc.tokens)
 *   3. reset + base + print (src/base.css)
 *   4. themes (src/themes.css)
 *   5. components (src/components/*.css, alphabetical order)
 *
 * Every emitted file is the same deterministic, byte-for-byte source text that
 * goes into the bundle — no reformatting, so importing base + one component
 * yields exactly the rules that the full bundle carries for that component.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));

const srcPath = (...parts) => path.join(here, '..', 'src', ...parts);
const readTrimmed = (file) => readFileSync(file, 'utf8').trimEnd();

/** Sources shared by the bundle, the base entry and the component entries. */
export function sources() {
  const layers = readTrimmed(srcPath('layers.css'));
  const tokens = readTrimmed(require.resolve('@forgekc/tokens/tokens.css'));
  const base = readTrimmed(srcPath('base.css'));
  const themes = readTrimmed(srcPath('themes.css'));
  const compDir = srcPath('components');
  const components = existsSync(compDir)
    ? readdirSync(compDir)
        .filter((f) => f.endsWith('.css'))
        .sort()
        .map((f) => ({ name: f.slice(0, -4), css: readTrimmed(path.join(compDir, f)) }))
    : [];
  return { layers, tokens, base, themes, components };
}

/** Components ordered so every dependency is emitted before the file that uses it. */
function orderedComponents(components) {
  const manifest = buildManifest();
  const byName = new Map(components.map((component) => [component.name, component]));
  const ordered = [];
  const seen = new Set();
  const visiting = new Set();
  const visit = (name) => {
    if (seen.has(name) || visiting.has(name)) return;
    visiting.add(name);
    for (const dependency of manifest[name]?.dependsOn ?? []) visit(dependency);
    visiting.delete(name);
    if (byName.has(name)) {
      seen.add(name);
      ordered.push(byName.get(name));
    }
  };
  [...byName.keys()].sort().forEach(visit);
  return ordered;
}

/** The full bundle — dependencies first, independent components alphabetical. */
export function buildCss() {
  const { layers, tokens, base, themes, components } = sources();
  const header = '/* ForgeKC styles — GENERATED: layers + tokens + base + components; do not edit by hand. */\n';
  const parts = [header, layers, tokens, base, themes];
  const joined = orderedComponents(components)
    .map((component) => component.css)
    .join('\n\n');
  if (joined) parts.push('/* --- components (Tier 3) --- */\n' + joined);
  return parts.join('\n\n') + '\n';
}

/** Layers + tokens + reset/base/print + themes + shared utilities. */
export function buildBaseCss() {
  const { layers, tokens, base, themes } = sources();
  return [layers, tokens, base, themes].join('\n\n') + '\n';
}

/** Every component entry, keyed by its file name (without .css). */
export function buildComponents() {
  return Object.fromEntries(sources().components.map(({ name, css }) => [name, css + '\n']));
}

/**
 * Component-to-component dependencies, derived from the class names each
 * component CSS references. Shared surfaces (popover/menu/select list) and all
 * tokens live in base.css, so they are not listed here.
 */
export function buildManifest() {
  const { components } = sources();
  const names = components.map((c) => c.name);
  const manifest = {};
  for (const { name, css } of components) {
    const active = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const dependsOn = new Set();
    for (const match of active.matchAll(/\.fkc-([a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
      const cls = match[1];
      for (const other of names) {
        if (other === name) continue;
        if (cls === other || cls.startsWith(`${other}__`) || cls.startsWith(`${other}-`)) {
          dependsOn.add(other);
        }
      }
    }
    manifest[name] = { file: `./components/${name}.css`, dependsOn: [...dependsOn].sort() };
  }
  return manifest;
}

/** Writes dist/forgekc.css, dist/base.css, dist/components/* and the manifest. */
export function writeDist() {
  const dist = path.join(here, '..', 'dist');
  const componentsDir = path.join(dist, 'components');
  // Start clean: a renamed/removed component must not keep publishing a dead CSS file.
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(componentsDir, { recursive: true });
  writeFileSync(path.join(dist, 'forgekc.css'), buildCss());
  // The "." export points to CSS; the types condition gives TS a valid module.
  writeFileSync(path.join(dist, 'index.d.ts'), 'export {};\n');
  writeFileSync(path.join(dist, 'base.css'), buildBaseCss());
  for (const [name, css] of Object.entries(buildComponents())) {
    writeFileSync(path.join(componentsDir, `${name}.css`), css);
  }
  writeFileSync(
    path.join(componentsDir, 'manifest.json'),
    JSON.stringify(buildManifest(), null, 2) + '\n'
  );
}

function main() {
  writeDist();
  console.log('[styles] dist/forgekc.css, dist/base.css, dist/components/* and manifest.json generated.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
