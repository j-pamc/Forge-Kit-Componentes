import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { animationsSettled } from './settled';

/**
 * G3 evidence — axe must stay clean in the *open* overlay states, not only on
 * the initial page: Dialog, Drawer, Menu and Toast.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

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

test('overlay states: axe clean with Dialog, Drawer, Menu and Toast open', async ({ page }) => {
  await page.goto('/showcase');

  await page.getByRole('button', { name: 'Edit project', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Edit project' })).toBeVisible();
  await page.waitForTimeout(300); // dialog enter transition
  await expectAxeClean(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Edit project' })).toBeHidden();

  await page.getByRole('button', { name: 'Open filters' }).click();
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  await page.waitForTimeout(300); // drawer enter transition
  await expectAxeClean(page);
  await page.keyboard.press('Escape');
  // Playwright's Firefox crashes when the drawer is queried right after an axe run while it closes; it does
  // not crash without axe, so users are not affected.
  await page.waitForTimeout(500); // drawer exit transition
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeHidden();

  await page.getByRole('button', { name: 'Actions', exact: true }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.waitForTimeout(200); // menu pop-in
  await expectAxeClean(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();

  await page.getByRole('button', { name: 'Notify success' }).click();
  await expect(page.getByText('Project saved')).toBeVisible();
  await page.waitForTimeout(250); // let the enter animation finish before axe samples colours
  await expectAxeClean(page);
});
