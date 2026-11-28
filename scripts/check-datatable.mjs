/**
 * Gate for a DataTable feature task: node scripts/check-datatable.mjs <resize-pin | column-menu | row-edit>
 * Runs the tests of that feature, every other DataTable test, the shared conformance tests, tsc, the style lint
 * and the API generator.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const react = path.join(root, 'packages/react');
const feature = process.argv[2];
const featureTests = {
  'resize-pin': 'test/data-table-columns.test.tsx -t "resizable|pinned"',
  'column-menu': 'test/data-table-columns.test.tsx -t "columnMenu"',
  'row-edit': 'test/data-table-row-edit.test.tsx'
}[feature];
if (!featureTests) {
  console.log('usage: node scripts/check-datatable.mjs <resize-pin | column-menu | row-edit>');
  process.exit(2);
}
const run = (cwd, command) => spawnSync(command, { cwd, shell: true, encoding: 'utf8' });
const steps = [
  [react, `npx vitest run ${featureTests}`],
  [react, 'npx vitest run test/data-table.test.tsx test/data-table-api.test.tsx test/api-gaps.test.tsx test/pagination.test.tsx test/conformance.test.ts test/props-conventions.test.ts test/messages-source.test.ts'],
  [react, 'npx tsc -p . --noEmit'],
  [path.join(root, 'packages/core'), 'npx vitest run test/locales.test.ts test/messages.test.ts'],
  [root, 'pnpm lint'],
  [root, 'node scripts/gen-component-api.mjs']
];
for (const [cwd, command] of steps) {
  const result = run(cwd, command);
  if (result.status !== 0) {
    console.log(`failed: ${command}\n${(result.stdout + result.stderr).slice(-2000)}`);
    process.exit(1);
  }
}
console.log('ok');
