import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  componentAliases,
  componentModes,
  componentNames,
  pageNames,
  retiredComponents
} from '../lib/catalog';

/**
 * CB1 — CloseButton is a shared building block, not a documentation page. It stays
 * exported and documented in its spec, while its old URL redirects to the Button page.
 */
describe('CloseButton — building block, not a docs page', () => {
  it('is not in the catalogue and is retired to the Button page', () => {
    expect(componentNames).not.toContain('CloseButton');
    expect(pageNames).not.toContain('CloseButton');
    expect(retiredComponents).toContain('CloseButton');
    expect(componentAliases.CloseButton).toEqual({ name: 'Button', section: '' });
    expect((componentModes.Button ?? []).some((mode) => mode.replaces.includes('CloseButton'))).toBe(
      false
    );
  });

  it('redirects the old URL to the Button page in both locales, permanently (308) in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.resetModules();
    const { default: config } = await import('../next.config.mjs');
    expect(config.redirects).toBeTypeOf('function');
    const redirects = await config.redirects!();
    for (const prefix of ['', '/pt-AO']) {
      const redirect = redirects.find(
        (entry) => entry.source === `${prefix}/docs/components/close-button`
      );
      expect(redirect).toEqual({
        source: `${prefix}/docs/components/close-button`,
        destination: `${prefix}/docs/components/button`,
        permanent: true
      });
    }
    vi.unstubAllEnvs();
  });

  it('keeps every alias redirect temporary (307) outside production, so the browser never caches it', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.resetModules();
    const { default: config } = await import('../next.config.mjs');
    const redirects = await config.redirects!();
    expect(redirects.length).toBeGreaterThan(0);
    expect(redirects.every((entry) => entry.permanent === false)).toBe(true);
    vi.unstubAllEnvs();
  });

  it('the Button page points close actions at Button icons and the built-in closes', async () => {
    const { readFile } = await import('node:fs/promises');
    const docs = await readFile(path.join(__dirname, '..', 'lib', 'component-docs.ts'), 'utf8');
    expect(docs).toContain(
      'For close actions use Button with an icon, or the built-in close of each component'
    );
  });
});
