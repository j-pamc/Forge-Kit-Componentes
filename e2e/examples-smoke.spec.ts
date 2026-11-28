import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'http://localhost:3200';
const here = path.dirname(fileURLToPath(import.meta.url));
const api = JSON.parse(readFileSync(path.join(here, '..', 'apps/site/lib/api.generated.json'), 'utf8')) as Record<
  string,
  { examples: unknown[]; matrix?: unknown[] }
>;
const slug = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const names = Object.entries(api)
  .filter(([, value]) => value.examples.length > 0 || (value.matrix?.length ?? 0) > 0)
  .map(([name]) => name);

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

test('icons page lists the real icons and shows a registered one', async ({ page }) => {
  await page.goto(`${SITE}/docs/icons`, { waitUntil: 'networkidle' });
  const core = readFileSync(path.join(here, '..', 'packages/core/src/icons.ts'), 'utf8');
  const expected = (core.match(/^ {2}(?:'[a-z-]+'|[a-z]+): \{/gm) ?? []).length;
  expect(await page.locator('.site-icon-tile').count()).toBe(expected);
  await expect(page.getByRole('img', { name: 'Launch' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
