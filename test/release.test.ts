/**
 * Spec tests — release guard (T1.7)
 *
 * The six public packages form a fixed group: one version, one tag.
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — plain ESM script without its own types
import { releaseVersions, checkRelease } from '../scripts/check-release-version.mjs';

describe('T1.7 — release guard', () => {
  it('reads the six public packages and leaves the private demo out', () => {
    const versions = releaseVersions() as Map<string, string>;
    expect(versions.size).toBe(6);
    expect([...versions.keys()].sort()).toEqual([
      '@forgekc/behaviors',
      '@forgekc/cli',
      '@forgekc/core',
      '@forgekc/react',
      '@forgekc/styles',
      '@forgekc/tokens'
    ]);
    expect(versions.has('@forgekc/demo-next')).toBe(false);
  });

  it('accepts a tag that matches the synchronized version', () => {
    const versions = new Map([
      ['@forgekc/react', '1.2.3'],
      ['@forgekc/core', '1.2.3'],
      ['@forgekc/behaviors', '1.2.3'],
      ['@forgekc/styles', '1.2.3'],
      ['@forgekc/tokens', '1.2.3']
    ]);
    expect(checkRelease('v1.2.3', versions)).toEqual([]);
    expect(checkRelease('v1.2.3-beta.1', new Map([...versions].map(([k]) => [k, '1.2.3-beta.1'])))).toEqual([]);
  });

  it('rejects a tag that does not match the packages', () => {
    const versions = new Map([['@forgekc/react', '1.2.3']]);
    expect(checkRelease('v1.2.4', versions).join()).toMatch(/does not match/);
  });

  it('rejects a fixed group that drifted apart', () => {
    const versions = new Map([
      ['@forgekc/react', '1.2.3'],
      ['@forgekc/core', '1.2.2']
    ]);
    expect(checkRelease('v1.2.3', versions).join()).toMatch(/out of sync/);
  });

  it('rejects a tag that is not v<semver>', () => {
    const versions = new Map([['@forgekc/react', '1.2.3']]);
    expect(checkRelease('1.2.3', versions).join()).toMatch(/not v<semver>/);
    expect(checkRelease('release-1.2.3', versions).join()).toMatch(/not v<semver>/);
  });
});
