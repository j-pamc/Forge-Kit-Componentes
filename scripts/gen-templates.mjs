/**
 * Collects the template sources (templates/) into packages/cli/data/templates.json, which the
 * site and the forgekc CLI use for previews, downloads and `forgekc add`.
 *
 *   node scripts/gen-templates.mjs           write the file
 *   node scripts/gen-templates.mjs --check   fail when the file is out of date
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const templates = path.join(root, 'templates');
const target = path.join(root, 'packages', 'cli', 'data', 'templates.json');

const read = (file) => readFileSync(path.join(templates, file), 'utf8').replace(/\r\n/g, '\n');

const ids = readdirSync(path.join(templates, 'screens'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const catalog = [];
const sources = { 'i18n.ts': read('i18n.ts'), 'flavours/i18n.tsx': read('flavours/i18n.tsx') };
for (const id of ids) {
  catalog.push(JSON.parse(read(`screens/${id}/meta.json`)));
  for (const name of ['Screen.tsx', 'texts.ts']) sources[`screens/${id}/${name}`] = read(`screens/${id}/${name}`);
}

const projects = [];
for (const entry of readdirSync(templates, { withFileTypes: true })) {
  if (!entry.isDirectory() || !existsSync(path.join(templates, entry.name, 'meta.json'))) continue;
  projects.push(JSON.parse(read(`${entry.name}/meta.json`)));
  for (const name of ['AdminApp.tsx', 'texts.ts']) sources[`${entry.name}/${name}`] = read(`${entry.name}/${name}`);
}

const versions = {};
for (const name of ['react', 'styles', 'core', 'behaviors', 'tokens']) {
  const file = path.join(root, 'packages', name, 'package.json');
  if (existsSync(file)) versions[name] = `^${JSON.parse(readFileSync(file, 'utf8')).version}`;
}

const output = JSON.stringify({ catalog, projects, versions, sources }, null, 2) + '\n';

if (process.argv.includes('--check')) {
  const current = existsSync(target) ? readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : '';
  if (current !== output) {
    console.error('packages/cli/data/templates.json is out of date: run pnpm templates:site');
    process.exit(1);
  }
} else {
  writeFileSync(target, output);
  console.log(`[templates] ${catalog.length} screens, ${projects.length} project(s) -> packages/cli/data/templates.json`);
}
