/**
 * Generates apps/site/lib/stats.generated.json from the repository (R8: the site never
 * states a number nobody measured). Run with: pnpm stats:site  (and commit the result).
 */
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sh = (cmd, cwd = root) => execSync(cmd, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

// unit tests: passed tests from `vitest run --reporter=json` in every package/app that has tests
let unit = 0;
for (const scope of ['packages', 'apps']) {
  for (const d of readdirSync(path.join(root, scope), { withFileTypes: true })) {
    const dir = path.join(root, scope, d.name);
    if (!d.isDirectory() || !existsSync(path.join(dir, 'package.json'))) continue;
    if (!JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')).scripts?.test) continue;
    const file = path.join(os.tmpdir(), `fkc-vitest-${d.name}.json`);
    // A stale stats file makes its own test fail; the report is still written and that is all we need.
    try { sh(`npx vitest run --reporter=json --outputFile="${file}"`, dir); } catch { /* read the report below */ }
    unit += JSON.parse(readFileSync(file, 'utf8')).numPassedTests;
  }
}

const e2e = Number(/Total: (\d+) tests/.exec(sh('npx playwright test -c e2e --project=chromium --list'))?.[1]);
const budget = /([\d.]+) KB gzip/.exec(sh('node scripts/check-budget.mjs'))?.[1];

const src = path.join(root, 'packages/react/src');
const contracts = readdirSync(src, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(path.join(src, d.name, 'component.json'))).length;
const specs = readdirSync(path.join(root, 'spec/components')).filter((f) => f.endsWith('.md')).length;
let stories = 0;
for (const f of readdirSync(src)) if (f.endsWith('.stories.tsx')) stories += (readFileSync(path.join(src, f), 'utf8').match(/^export const /gm) ?? []).length;

const stats = { unit, e2e, stories, contracts, specs, dataTableGzipKb: Number(budget) };
if (Object.values(stats).some((v) => !Number.isFinite(v))) throw new Error('stats: a measurement failed ' + JSON.stringify(stats));
writeFileSync(path.join(root, 'apps/site/lib/stats.generated.json'), JSON.stringify(stats, null, 2) + '\n');
console.log('[stats]', JSON.stringify(stats));
