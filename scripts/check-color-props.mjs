/**
 * Gate for the color and background props of a component.
 *   node scripts/check-color-props.mjs <Component> <test-file-name>
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [name, testName] = process.argv.slice(2);
const kebab = (name ?? '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
let failed = false;
const fail = (message) => {
  failed = true;
  console.error(`[color-props] ${name}: ${message}`);
};
const read = (file) => (existsSync(path.join(root, file)) ? readFileSync(path.join(root, file), 'utf8') : '');
const src = read(`packages/react/src/${name}.tsx`);
const css = read(`packages/styles/src/components/${kebab}.css`);
const test = read(`packages/react/test/${testName}`);
if (!/\bcolor\?:\s*string/.test(src)) fail('props must declare `color?: string`');
if (!/\bbackground\?:\s*string/.test(src)) fail('props must declare `background?: string`');
if (!src.includes('colorStyle(')) fail("must use colorStyle() from './color-props'");
if (!src.includes('useContrastWarning(')) fail("must call useContrastWarning() from './color-props'");
if (!new RegExp(`--fkc-${kebab}-fg`).test(css) || !new RegExp(`--fkc-${kebab}-bg`).test(css)) fail(`${kebab}.css must define and use --fkc-${kebab}-fg and --fkc-${kebab}-bg`);
if (!/\/\*\*[^*]*\*\/\s*\n\s*(color|background)\?:/.test(src)) fail('color and background need a JSDoc line');
if (!test.includes('background')) fail('the test file must cover background');
function step(label, args) {
  const r = spawnSync('pnpm', args, { cwd: root, shell: true, encoding: 'utf8' });
  if (r.status !== 0) fail(`${label} failed:\n${(r.stdout + r.stderr).split('\n').slice(-25).join('\n')}`);
}
if (!failed) {
  step('typecheck', ['--filter', '@forgekc/react', 'typecheck']);
  step('unit test', ['--filter', '@forgekc/react', 'exec', 'vitest', 'run', `test/${testName}`]);
  step('style lint', ['lint']);
}
if (failed) process.exit(1);
console.log(`[color-props] ${name}: ok`);
