/**
 * Gate for a form control that must satisfy the shared prop conformance test.
 *   node scripts/check-field.mjs <Name>
 * Runs the conformance cases of that component, the existing test files that render it, and tsc.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const react = path.join(root, 'packages/react');
const name = process.argv[2];
const run = (command) => spawnSync(command, { cwd: react, shell: true, encoding: 'utf8' });

const testDir = path.join(react, 'test');
const files = readdirSync(testDir).filter(
  (f) => /\.test\.tsx?$/.test(f) && f !== 'field-conformance.test.tsx' && new RegExp(`<${name}[\\s>/]`).test(readFileSync(path.join(testDir, f), 'utf8'))
);

const steps = [
  ['conformance', `npx vitest run test/field-conformance.test.tsx -t "conformance ${name} "`],
  ...(['Select', 'Combobox'].includes(name) ? [['readOnly behaviour', `npx vitest run test/field-conformance.test.tsx -t "${name}: the list does not open"`]] : []),
  ...(files.length > 0 ? [['existing tests', `npx vitest run ${files.map((f) => `test/${f}`).join(' ')}`]] : []),
  ['types', 'npx tsc -p . --noEmit']
];
for (const [label, command] of steps) {
  const result = run(command);
  if (result.status !== 0) {
    console.log(`${label} failed:\n${(result.stdout + result.stderr).slice(-1800)}`);
    process.exit(1);
  }
}
const api = spawnSync('node scripts/gen-component-api.mjs', { cwd: root, shell: true, encoding: 'utf8' });
if (api.status !== 0) {
  console.log(`api generation failed:\n${(api.stdout + api.stderr).slice(-800)}`);
  process.exit(1);
}
console.log('ok');
