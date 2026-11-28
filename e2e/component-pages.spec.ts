import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

const SITE = 'http://localhost:3200';
const api = JSON.parse(readFileSync(path.join(here, '..', 'apps/site/lib/api.generated.json'), 'utf8')) as Record<
  string,
  { examples: unknown[]; matrix?: unknown[] }
>;
const slug = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const withExamples = Object.entries(api).filter(([, value]) => value.examples.length > 0 || (value.matrix?.length ?? 0) > 0).map(([name]) => name);

test('generated examples exist for the components that have literal stories', () => {
  expect(withExamples.length).toBeGreaterThan(20);
});

for (const name of withExamples) {
  test(`component page ${name}: examples render, no overflow at 360px, axe clean`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${SITE}/docs/components/${slug(name)}`, { waitUntil: 'networkidle' });
    const cards = page.locator('.site-example');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).include('main').exclude('[data-fkc-color="disabled"], [data-fkc-disabled], [aria-disabled="true"]') // WCAG 1.4.3 exempts inactive components
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}

for (const name of Object.keys(api)) {
  test(`component page ${name}: has a preview`, async ({ page }) => {
    await page.goto(`${SITE}/docs/components/${slug(name)}`);
    const preview = page.locator('.site-preview').first();
    await expect(preview).toBeVisible();
    await expect(preview).not.toContainText('No preview for this component yet');
  });
}

test('a functional component is shown once, working, and not once per view (Scheduler)', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/scheduler`);
  await expect(page.getByRole('heading', { name: /view options/i })).toHaveCount(0);
  const scheduler = page.locator('.site-preview .fkc-scheduler').first();
  await expect(scheduler).toBeVisible();
  await scheduler.locator('[data-fkc-view-option="month"]').click();
  await expect(scheduler).toHaveAttribute('data-fkc-view', 'month');
  await scheduler.locator('[data-fkc-view-option="agenda"]').click();
  await expect(scheduler).toHaveAttribute('data-fkc-view', 'agenda');
});
