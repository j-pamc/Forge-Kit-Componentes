import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { animationsSettled } from './settled';

/**
 * Dark mode with overlays open: the surface, the backdrop and the status colours
 * must keep WCAG AA contrast, not only the closed page.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function dark(page: Page) {
  await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'dark'));
  await page.waitForTimeout(350);
}

async function expectAxeClean(page: Page) {
  await animationsSettled(page);
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target)
    }))
  ).toEqual([]);
}

test('dark overlay states: axe clean with Dialog, Drawer, Menu and Toast open', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'colour checks are engine-neutral');
  await page.goto('http://localhost:3100/showcase', { waitUntil: 'networkidle' });
  await dark(page);

  await page.getByRole('button', { name: 'Edit project', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Edit project' })).toBeVisible();
  await page.waitForTimeout(300);
  await expectAxeClean(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Edit project' })).toBeHidden();

  await page.getByRole('button', { name: 'Open filters' }).click();
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  await page.waitForTimeout(300);
  await expectAxeClean(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeHidden();

  await page.getByRole('button', { name: 'Actions', exact: true }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.waitForTimeout(200);
  await expectAxeClean(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();

  await page.getByRole('button', { name: 'Notify success' }).click();
  await expect(page.getByText('Project saved')).toBeVisible();
  await page.waitForTimeout(250);
  await expectAxeClean(page);
});
