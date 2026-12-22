/**
 * Site chrome landmarks: header and footer navigation must not share the same accessible name.
 */
import { describe, it, expect } from 'vitest';
import { texts } from '../lib/locales';

describe('site chrome landmarks', () => {
  for (const [locale, pack] of Object.entries(texts)) {
    it(`${locale} names the header and footer differently`, () => {
      expect(pack.nav.label.length).toBeGreaterThan(0);
      expect(pack.nav.footerLabel.length).toBeGreaterThan(0);
      expect(pack.nav.footerLabel).not.toBe(pack.nav.label);
    });
  }
});
