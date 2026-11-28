import { test, expect } from '@playwright/test';

/**
 * T7.6 — the showcase DataTable reacts to its container: card list below
 * 48rem, priority 4/5 columns hidden between 48 and 64rem, full table above.
 */
test('showcase: DataTable adapts from cards to the full table', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/showcase');

  const table = page.locator('.fkc-data-table');
  const cards = table.getByRole('list', { name: 'Tasks' });
  await expect(cards).toBeVisible();
  await expect(table.getByRole('grid')).toHaveCount(0);
  await expect(cards.getByText('Task').first()).toBeVisible();
  await expect(cards.getByText('Status').first()).toBeVisible();
  await expect(cards.getByText('Id')).toHaveCount(0); // priority 4 is table-only
  await expect(table.getByLabel('Sort by')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('data-table-390.png') });

  await page.setViewportSize({ width: 900, height: 900 });
  await expect(table.getByRole('grid', { name: 'Tasks' })).toBeVisible();
  await expect(cards).toHaveCount(0);
  await expect(table.getByRole('columnheader', { name: 'Status' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'Id' })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('data-table-900.png') });

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(table.getByRole('columnheader', { name: 'Id' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('data-table-1440.png') });
});
