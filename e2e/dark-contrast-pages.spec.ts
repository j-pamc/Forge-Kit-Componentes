import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { animationsSettled } from './settled';

/**
 * Dark mode is not only the component pages. The site chrome, the guides, the demo
 * and the PT route must keep WCAG AA contrast when the theme is switched.
 */
const SITE = 'http://localhost:3200';
const DEMO = 'http://localhost:3100';

const SITE_ROUTES = [
  '/',
  '/docs',
  '/docs/install',
  '/docs/approach',
  '/docs/css-variables',
  '/docs/javascript',
  '/docs/accessibility',
  '/docs/forms',
  '/docs/forms-validation',
  '/docs/layout',
  '/docs/customize-theme',
  '/docs/customize-components',
  '/docs/components',
  '/docs/icons',
  '/docs/templates',
  '/pt-AO/docs/install',
  '/pt-AO/docs/forms'
];

const DEMO_ROUTES = ['/showcase', '/workspace/tasks', '/login'];

async function darkAxe(page, url: string) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'dark'));
  await page.waitForTimeout(350);
  await animationsSettled(page);
  const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => ({
        target: node.target,
        summary: node.failureSummary?.slice(0, 260)
      }))
    }))
  ).toEqual([]);
}

for (const route of SITE_ROUTES) {
  test(`dark contrast page: ${route}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'colour checks are engine-neutral');
    await darkAxe(page, `${SITE}${route}`);
  });
}

for (const route of DEMO_ROUTES) {
  test(`dark contrast demo: ${route}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'colour checks are engine-neutral');
    await darkAxe(page, `${DEMO}${route}`);
  });
}
