import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { animationsSettled } from './settled';
import { pages, slug } from './catalog';

/**
 * Dark mode is a first-class mode: every component page must keep WCAG AA contrast
 * when the theme is switched without a reload. Chromium only; contrast is colour math.
 */
const SITE = 'http://localhost:3200';

for (const name of pages) {
  test(`dark contrast: ${name}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'colour checks are engine-neutral');
    await page.goto(`${SITE}/docs/components/${slug(name)}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'dark'));
    await page.waitForTimeout(350);
    await animationsSettled(page);
    const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        nodes: violation.nodes.map((node) => ({
          target: node.target,
          summary: node.failureSummary?.slice(0, 300)
        }))
      }))
    ).toEqual([]);
  });
}
