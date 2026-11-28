/**
 * Post-build step for the TypeScript packages: adds the file extension to every relative import in
 * dist (.js and .d.ts), because strict ESM consumers (webpack 5, Node) refuse extensionless specifiers.
 *   node ../../scripts/add-js-extensions.mjs dist
 * A specifier that points at a folder becomes <folder>/index.js. Idempotent.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.argv[2] ?? 'dist');
if (!existsSync(dir)) {
  console.error(`[extensions] ${dir} does not exist`);
  process.exit(2);
}

const walk = (folder) =>
  readdirSync(folder).flatMap((name) => {
    const full = path.join(folder, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}(?:\/[^'"]*)?)\2/g;

const fix = (file, specifier) => {
  if (/\.(?:[cm]?js|json|css)$/.test(specifier)) return specifier;
  const base = path.resolve(path.dirname(file), specifier);
  if (existsSync(`${base}.js`)) return `${specifier}.js`;
  if (existsSync(path.join(base, 'index.js'))) return `${specifier.replace(/\/$/, '')}/index.js`;
  return specifier;
};

let changed = 0;
for (const file of walk(dir)) {
  if (!/\.(?:js|d\.ts)$/.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  const next = text.replace(SPECIFIER, (match, head, quote, specifier) => {
    const fixed = fix(file, specifier);
    return fixed === specifier ? match : `${head}${quote}${fixed}${quote}`;
  });
  if (next !== text) {
    writeFileSync(file, next);
    changed += 1;
  }
}
console.log(`[extensions] ${dir}: ${changed} files updated`);
