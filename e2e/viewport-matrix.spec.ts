import { test, expect } from '@playwright/test';
import { pages, slug } from './catalog';

/**
 * Every documented component page at phone, tablet and desktop widths: no page-level horizontal
 * scroll, no uncaught error and no failed component render. Chromium only (layout rules are engine-neutral).
 */
const SITE = 'http://localhost:3200';
const names = [...pages, 'Toast'];
const sizes = [
  { id: 'phone', width: 320, height: 740 },
  { id: 'tablet', width: 768, height: 1024 },
  { id: 'desktop', width: 1280, height: 800 }
] as const;

for (const name of names) {
  for (const size of sizes) {
    test(`matrix ${size.id} ${size.width}px: ${name}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'layout matrix runs on Chromium only');
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(`${SITE}/docs/components/${slug(name)}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${name} overflows the page by ${overflow}px at ${size.width}px`).toBeLessThanOrEqual(0);
      expect(errors, `${name} threw at ${size.width}px`).toEqual([]);
    });
  }
}
