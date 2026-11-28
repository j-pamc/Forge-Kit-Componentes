import { describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import stats from '../lib/stats.generated.json';

const root = path.join(__dirname, '..', '..', '..');

/** R8: site numbers come from the repository. Re-run `pnpm stats:site` when this fails. */
describe('generated site stats', () => {
  it('matches the component contracts and specs on disk', () => {
    const src = path.join(root, 'packages/react/src');
    const contracts = readdirSync(src, { withFileTypes: true }).filter(
      (d) => d.isDirectory() && existsSync(path.join(src, d.name, 'component.json'))
    ).length;
    const specs = readdirSync(path.join(root, 'spec/components')).filter((f) => f.endsWith('.md')).length;
    expect(stats.contracts).toBe(contracts);
    expect(stats.specs).toBe(specs);
  });

  it('has positive measured values', () => {
    for (const value of Object.values(stats)) expect(value).toBeGreaterThan(0);
  });
});

/** R8: the API tables are generated; this fails when a props interface changed without `pnpm api:site`. */
describe('generated component API', () => {
  it('is up to date with the props interfaces and contracts', () => {
    expect(() => execSync('node scripts/gen-component-api.mjs --check', { cwd: root, stdio: 'pipe' })).not.toThrow();
  }, 60000);
});
