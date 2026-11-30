/**
 * Spec tests — THIRD_PARTY_NOTICES generator (T1.6)
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — plain ESM script without its own types
import { publishedPackages, renderNotices } from '../scripts/generate-notices.mjs';

describe('T1.6 — third-party notices', () => {
  it('lists the six public packages and excludes the private demo', () => {
    const packages = publishedPackages() as Array<{ name: string; version: string }>;
    expect(packages).toHaveLength(6);
    expect(packages.map((pkg) => pkg.name)).toEqual([
      '@forgekc/behaviors',
      '@forgekc/cli',
      '@forgekc/core',
      '@forgekc/react',
      '@forgekc/styles',
      '@forgekc/tokens'
    ]);
    expect(packages.every((pkg) => pkg.name !== '@forgekc/demo-next')).toBe(true);
  });

  it('states the MIT license and that no third-party code is distributed', () => {
    const markdown = renderNotices([
      { name: '@forgekc/react', version: '1.0.0' },
      { name: '@forgekc/tokens', version: '1.0.0' }
    ]);
    expect(markdown).toContain('MIT License');
    expect(markdown).toContain('no third-party code');
    expect(markdown).toContain('zero runtime dependencies');
    expect(markdown).toContain('@forgekc/react');
    expect(markdown).toContain('@forgekc/tokens');
    expect(markdown).not.toMatch(/Copyright \(c\) (?!ForgeKC)/);
  });

  it('is deterministic and has no volatile dates or hashes', () => {
    const packages = [{ name: '@forgekc/react', version: '1.0.0' }];
    expect(renderNotices(packages)).toBe(renderNotices(packages));
    expect(renderNotices(packages)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });
});
