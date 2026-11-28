/**
 * Gate for a new component: files, wiring and the project checks.
 *   node scripts/check-component.mjs <Name> [--fast]
 * --fast skips the slow repository-wide commands and only checks files and wiring.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2];
const fast = process.argv.includes('--fast');
if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name)) {
  console.error('usage: node scripts/check-component.mjs <PascalName> [--fast]');
  process.exit(2);
}
const kebab = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
let failed = false;
const fail = (message) => {
  failed = true;
  console.error(`[component] ${name}: ${message}`);
};
const read = (file) => (existsSync(path.join(root, file)) ? readFileSync(path.join(root, file), 'utf8') : '');

const required = [
  `packages/react/src/${name}.tsx`,
  `packages/react/src/${name}/component.json`,
  `packages/react/src/${name}.stories.tsx`,
  `packages/react/test/${kebab}.test.tsx`,
  `packages/styles/src/components/${kebab}.css`,
  `spec/components/${name}.md`
];
for (const file of required) if (!existsSync(path.join(root, file))) fail(`missing ${file}`);

const exportPattern = new RegExp(String.raw`export \{[^}]*\b${name}\b[^}]*\} from '[./]+/?${name}'`);
const entryFiles = existsSync(path.join(root, 'packages/react/src/entries'))
  ? readdirSync(path.join(root, 'packages/react/src/entries')).map((file) => `packages/react/src/entries/${file}`)
  : [];
// A component is exported from the main entry or from a subpath entry (ADR-0006).
if (![ 'packages/react/src/index.ts', ...entryFiles ].some((file) => exportPattern.test(read(file)))) {
  fail('not exported from packages/react/src/index.ts or a file in packages/react/src/entries');
}
if (!read('apps/site/lib/catalog.ts').includes(`'${name}'`)) fail("not listed in apps/site/lib/catalog.ts");
if (!read('apps/site/lib/component-docs.ts').includes(`${name}: {`)) fail('no entry in apps/site/lib/component-docs.ts');
const css = read(`packages/styles/src/components/${kebab}.css`);
if (css && !css.includes('@layer fkc.components')) fail('css must be inside @layer fkc.components');
const tsx = read(`packages/react/src/${name}.tsx`);
if (tsx && /dangerouslySetInnerHTML|\beval\(/.test(tsx)) fail('unsafe HTML or eval');
if (tsx && !tsx.includes(`${name}.displayName`)) fail('missing displayName');

function step(label, command, args) {
  const result = spawnSync(command, args, { cwd: root, shell: true, encoding: 'utf8' });
  if (result.status !== 0) {
    fail(`${label} failed:\n${(result.stdout + result.stderr).split('\n').slice(-25).join('\n')}`);
  }
}

if (!failed && !fast) {
  step('react typecheck', 'pnpm', ['--filter', '@forgekc/react', 'typecheck']);
  step('style lint', 'pnpm', ['lint']);
  step(`unit test ${kebab}`, 'pnpm', ['--filter', '@forgekc/react', 'exec', 'vitest', 'run', `test/${kebab}.test.tsx`, 'test/conformance.test.ts', 'test/messages-source.test.ts', 'test/props-conventions.test.ts']);
  step('message packs', 'pnpm', ['--filter', '@forgekc/core', 'exec', 'vitest', 'run', 'test/locales.test.ts', 'test/messages.test.ts']);
}

if (failed) process.exit(1);
console.log(`[component] ${name}: ok${fast ? ' (fast)' : ''}`);
