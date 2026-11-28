/**
 * Gate for a review-fix task: node scripts/check-fix.mjs <Name>
 *  - public props of every component are unchanged (api.generated.json identical to HEAD after regeneration)
 *  - at least one test file changed (or was added) under packages/react/test
 *  - the tests that render the component, the shared conformance tests, tsc, lint and messages tests pass
 */
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const react = path.join(root, 'packages/react');
const name = process.argv[2];
if (!name) {
  console.log('usage: node scripts/check-fix.mjs <ComponentName>');
  process.exit(2);
}
const run = (cwd, command) => spawnSync(command, { cwd, shell: true, encoding: 'utf8' });
const fail = (label, result) => {
  console.log(`${label} failed:\n${(result.stdout + result.stderr).slice(-1800)}`);
  process.exit(1);
};

// 1. props frozen
const gen = run(root, 'node scripts/gen-component-api.mjs');
if (gen.status !== 0) fail('api generation', gen);
const surface = (json) =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(JSON.parse(json)).map(([n, c]) => [n, (c.props ?? []).map((p) => [p.name, p.kind, p.type, p.required, p.default])])
    )
  );
const before = run(root, 'git show HEAD:apps/site/lib/api.generated.json');
const after = readFileSync(path.join(root, 'apps/site/lib/api.generated.json'), 'utf8');
if (before.status !== 0 || surface(before.stdout) !== surface(after)) {
  console.log('The public props changed (name, type, required or default) compared with HEAD. Props are frozen in this task: revert the prop change. Changes to descriptions are fine.');
  process.exit(1);
}

// 2. a regression test was written
const tracked = run(root, 'git diff -U0 -- packages/react/test').stdout;
const untracked = run(root, 'git ls-files --others --exclude-standard -- packages/react/test').stdout.split(/\r?\n/).filter(Boolean);
const added = untracked.map((f) => readFileSync(path.join(root, f), 'utf8')).join('\n');
if (!tracked.includes(name) && !added.includes(name)) {
  console.log(`No test mentioning ${name} was added or changed under packages/react/test. Each fix needs a regression test.`);
  process.exit(1);
}

// 3. tests
const testDir = path.join(react, 'test');
const files = readdirSync(testDir).filter(
  (f) => /\.test\.tsx?$/.test(f) && new RegExp(`<${name}[\\s>/]`).test(readFileSync(path.join(testDir, f), 'utf8'))
);
const steps = [
  [react, `npx vitest run ${[...new Set(files.map((f) => `test/${f}`))].join(' ') || 'test/conformance.test.ts'}`],
  [react, 'npx vitest run test/conformance.test.ts test/props-conventions.test.ts test/messages-source.test.ts'],
  [react, 'npx tsc -p . --noEmit'],
  [path.join(root, 'packages/core'), 'npx vitest run test/locales.test.ts test/messages.test.ts'],
  [root, 'pnpm lint']
];
for (const [cwd, command] of steps) {
  const result = run(cwd, command);
  if (result.status !== 0) fail(command, result);
}
console.log('ok');
