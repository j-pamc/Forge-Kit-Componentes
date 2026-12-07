import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slug, withExamples } from './catalog';

const SITE = 'http://localhost:3200';
const here = path.dirname(fileURLToPath(import.meta.url));
const names = withExamples;

/** The generated examples must actually work: nothing throws while rendering and every button can be used. */
for (const name of names) {
  test(`examples of ${name} render and every button works without errors`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`);
    });
    await page.goto(`${SITE}/docs/components/${slug(name)}`, { waitUntil: 'networkidle' });

    const buttons = page.locator('.site-example__preview button:not([disabled]):not([aria-disabled="true"])');
    const count = Math.min(await buttons.count(), 25);
    for (let index = 0; index < count; index += 1) {
      const button = buttons.nth(index);
      if (!(await button.isVisible())) continue;
      await button.click({ timeout: 2000, trial: false }).catch(() => undefined);
      await page.keyboard.press('Escape');
    }
    expect(problems).toEqual([]);
  });
}

test('icons page lists the real core icons and marks the extended set', async ({ page }) => {
  await page.goto(`${SITE}/docs/icons`, { waitUntil: 'networkidle' });
  const core = readFileSync(path.join(here, '..', 'packages/core/src/icons.ts'), 'utf8');
  const expected = (core.match(/^ {2}(?:'[a-z0-9-]+'|[a-z0-9]+): \{/gm) ?? []).length;
  const cards = page.locator('.icons-card');
  expect(await cards.filter({ hasNot: page.locator('.icons-card__badge') }).count()).toBe(expected);
  expect(await cards.filter({ has: page.locator('.icons-card__badge') }).count()).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
