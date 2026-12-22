/**
 * TASK-065: the per-component CSS entries must be usable on their own and a typical
 * page must stay under 40 KB gzip. The manifest lists the dependencies of each entry.
 *   node scripts/check-css-split.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'packages/styles/dist');
const manifestFile = path.join(dist, 'components/manifest.json');
if (!existsSync(manifestFile)) {
  console.error('[css] packages/styles/dist/components/manifest.json is missing — run pnpm build');
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));

const resolve = (name, seen = new Set(), order = []) => {
  if (seen.has(name)) return order;
  const entry = manifest[name];
  if (!entry) {
    console.error(`[css] unknown component entry: ${name}`);
    process.exitCode = 1;
    return order;
  }
  seen.add(name);
  for (const dependency of entry.dependsOn) resolve(dependency, seen, order);
  order.push(name);
  return order;
};

const page = ['button', 'input', 'select', 'form', 'field-messages', 'dialog'];
const order = page.flatMap((name) => resolve(name));
const seen = new Set(order);
const parts = [path.join(dist, 'base.css')];
for (const name of seen) {
  const file = path.join(dist, manifest[name].file);
  if (!existsSync(file)) {
    console.error(`[css] missing ${manifest[name].file}`);
    process.exitCode = 1;
    continue;
  }
  parts.push(file);
}
const css = parts.map((file) => readFileSync(file, 'utf8')).join('\n');
const gzip = gzipSync(Buffer.from(css)).length / 1024;
const budget = 40;
console.log(
  `[css] typical page: ${seen.size} component entries, ${gzip.toFixed(1)} KB gzip (limit ${budget} KB)`
);
if (gzip > budget) {
  console.error(`[css] ${gzip.toFixed(1)} KB gzip exceeds the ${budget} KB budget`);
  process.exitCode = 1;
}
