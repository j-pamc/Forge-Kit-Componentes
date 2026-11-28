/**
 * Spec tests — T1.5 forbidden-license classifier.
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — plain ESM script without its own types
import { isForbidden } from '../scripts/snippet-scan.mjs';

describe('T1.5 — forbidden license expressions', () => {
  it('rejects copyleft, source-available, commercial and unknown expressions', () => {
    for (const expression of [
      'gpl-3.0-plus',
      'agpl-3.0',
      'lgpl-2.1',
      'sspl-1.0',
      'busl-1.1',
      'proprietary-license',
      'commercial-license',
      'unknown',
      'unknown-license-reference'
    ]) {
      expect(isForbidden(expression), expression).toBe(true);
    }
  });

  it('accepts the permissive expressions used by the project', () => {
    for (const expression of ['mit', 'apache-2.0', 'bsd-3-clause', 'isc', 'mpl-2.0', 'cc-by-4.0']) {
      expect(isForbidden(expression), expression).toBe(false);
    }
  });
});
