import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pages, slug, withExamples } from './catalog';

const SITE = 'http://localhost:3200';

test('generated examples exist for the components that have literal stories', () => {
  expect(withExamples.length).toBeGreaterThan(20);
});

for (const name of withExamples) {
  test(`component page ${name}: examples render, no overflow at 360px, axe clean`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${SITE}/docs/components/${slug(name)}`, { waitUntil: 'networkidle' });
    // A component whose stories only vary matrix props shows one usage snippet instead of example cards.
    const cards = page.locator('.site-example, #usage');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    // Before hydration a scrolling region has no tab stop yet, so the check repeats until the page settles.
    await expect(async () => {
      const results = await new AxeBuilder({ page }).include('main').exclude('[data-fkc-color="disabled"], [data-fkc-disabled], [aria-disabled="true"]') // WCAG 1.4.3 exempts inactive components
        .withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} ${v.nodes[0]?.target.join(" ")} ${v.nodes[0]?.html.slice(0, 160)}`)).toEqual([]);
    }).toPass({ timeout: 15_000 });
  });
}

for (const name of pages) {
  test(`component page ${name}: has a preview`, async ({ page }) => {
    await page.goto(`${SITE}/docs/components/${slug(name)}`);
    const preview = page.locator('.site-preview').first();
    await expect(preview).toBeVisible();
    await expect(preview).not.toContainText('No preview for this component yet');
  });
}

test('a functional component is shown once, working, and not once per view (Scheduler)', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/scheduler`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: /view options/i })).toHaveCount(0);
  const scheduler = page.locator('.site-preview .fkc-scheduler').first();
  await expect(scheduler).toBeVisible();
  // A click before React hydrates the page changes nothing: repeat it until it does.
  await expect(async () => {
    await scheduler.locator('[data-fkc-view-option="month"]').click();
    await expect(scheduler).toHaveAttribute('data-fkc-view', 'month', { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await scheduler.locator('[data-fkc-view-option="agenda"]').click();
  await expect(scheduler).toHaveAttribute('data-fkc-view', 'agenda');
});
