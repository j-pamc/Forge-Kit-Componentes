/**
 * Gate for the single `error` contract of a field component (TASK-048).
 *   node scripts/check-error-prop.mjs <Component> <test-file-name>
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [name, testName] = process.argv.slice(2);
if (!name || !testName) {
  console.error('usage: node scripts/check-error-prop.mjs <Component> <test-file-name>');
  process.exit(2);
}
let failed = false;
const fail = (message) => {
  failed = true;
  console.error(`[error-prop] ${name}: ${message}`);
};
const srcFile = path.join(root, `packages/react/src/${name}.tsx`);
const testFile = path.join(root, `packages/react/test/${testName}`);
const src = existsSync(srcFile) ? readFileSync(srcFile, 'utf8') : '';
const test = existsSync(testFile) ? readFileSync(testFile, 'utf8') : '';
if (!src) fail(`missing ${srcFile}`);
if (!/error\??:\s*boolean\s*\|\s*string/.test(src)) fail('props must declare `error?: boolean | string`');
if (/errorMessage\??\s*:/.test(src)) fail('`errorMessage` must not exist; use `error="message"`');
if (!/\berror=\{true\}/.test(test) && !/\berror(\s|>)/.test(test)) {
  fail('the test file must cover boolean error');
}
if (!/\berror=("|')/.test(test) && !/\berror=\{\s*["'`]/.test(test)) {
  fail('the test file must cover a string error');
}

function step(label, command, args) {
  const result = spawnSync(command, args, { cwd: root, shell: true, encoding: 'utf8' });
  if (result.status !== 0) fail(`${label} failed:\n${(result.stdout + result.stderr).split('\n').slice(-25).join('\n')}`);
}
if (!failed) {
  step('typecheck', 'pnpm', ['--filter', '@forgekc/react', 'typecheck']);
  step('unit test', 'pnpm', ['--filter', '@forgekc/react', 'exec', 'vitest', 'run', `test/${testName}`]);
}
if (failed) process.exit(1);
console.log(`[error-prop] ${name}: ok`);
