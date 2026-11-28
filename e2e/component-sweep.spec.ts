import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Sweep over every documented component page: no page-level horizontal scroll at 320 px, in light
 * LTR and in dark RTL (R1, R2). A screenshot of each case is written to test-results/sweep for a
 * human look; only the overflow is asserted. Chromium only: the layout rules are engine-neutral.
 */
const SITE = 'http://localhost:3200';
const api = JSON.parse(readFileSync(path.join(process.cwd(), 'apps', 'site', 'lib', 'api.generated.json'), 'utf8')) as Record<string, unknown>;
const slug = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const names = [...Object.keys(api), 'Toast'];

const variants = [
  { id: 'light-ltr', dir: 'ltr', mode: 'light' },
  { id: 'dark-rtl', dir: 'rtl', mode: 'dark' }
] as const;

for (const name of names) {
  for (const variant of variants) {
    test(`sweep ${variant.id} 320px: ${name}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'layout sweep runs on Chromium only');
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(`${SITE}/docs/components/${slug(name)}`, { waitUntil: 'networkidle' });
      await page.evaluate(({ dir, mode }) => {
        document.documentElement.dir = dir;
        document.documentElement.setAttribute('data-mode', mode);
      }, variant);
      await page.waitForTimeout(150);
      await page.screenshot({ path: `test-results/sweep/${slug(name)}-${variant.id}.png`, fullPage: true });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${name} overflows the page by ${overflow}px`).toBeLessThanOrEqual(0);
    });
  }
}
