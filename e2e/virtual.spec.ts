import { test, expect } from '@playwright/test';

/** R6: a 5,000-option editable Select keeps only a window of rows in the DOM and the list is height-bounded. */
test('editable Select with 5,000 options is windowed and keeps the active option in view', async ({ page }) => {
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  const combobox = page.getByRole('combobox', { name: /Stress test/ });
  await combobox.scrollIntoViewIfNeeded();
  await combobox.click();
  await combobox.fill('Item');
  await expect(page.locator('.fkc-select__list [role=option]').first()).toBeVisible();

  expect(await page.locator('.fkc-select__list [role=option]').count()).toBeLessThan(60);
  await expect(page.locator('.fkc-select__list [role=option]').first()).toHaveAttribute('aria-setsize', '5000');

  for (let i = 0; i < 60; i += 1) await page.keyboard.press('ArrowDown');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const id = document.querySelector('[role=combobox][aria-expanded=true]')?.getAttribute('aria-activedescendant');
        const el = id ? document.getElementById(id) : null;
        const list = document.querySelector('.fkc-select__list');
        if (!el || !list) return false;
        const row = el.getBoundingClientRect();
        const box = list.getBoundingClientRect();
        return row.top >= box.top - 1 && row.bottom <= box.bottom + 1;
      })
    )
    .toBe(true);

  const listHeight = await page.evaluate(() => document.querySelector('.fkc-select__list')!.getBoundingClientRect().height);
  expect(listHeight).toBeLessThanOrEqual(300);
});

test('DataTable with 10,000 rows keeps a window in the DOM and reaches the last row', async ({ page }) => {
  await page.goto('/stress', { waitUntil: 'networkidle' });
  const table = page.getByRole('table', { name: 'Windowed rows' });
  await table.scrollIntoViewIfNeeded();
  const rows = page.locator('.fkc-data-table__wrap[data-fkc-virtual] tbody tr[data-fkc-row]');
  expect(await rows.count()).toBeLessThan(60);
  // Budget: 10k rows must stay under 3k DOM nodes and reach the end within 5s.
  expect(await page.evaluate(() => document.querySelectorAll('*').length)).toBeLessThan(3000);
  const started = Date.now();
  await page.evaluate(() => {
    const wrap = document.querySelector<HTMLElement>('.fkc-data-table__wrap[data-fkc-virtual]')!;
    wrap.scrollTop = wrap.scrollHeight;
  });
  await expect(rows.last()).toContainText('Task 10000', { timeout: 5000 });
  expect(Date.now() - started).toBeLessThan(5000);
  await expect(rows.last()).toHaveAttribute('aria-rowindex', '10001');
});

test('DataTable card layout (narrow) is windowed too and reaches the last card', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/stress', { waitUntil: 'networkidle' });
  const cards = page.locator('.fkc-data-table__cards-wrap[data-fkc-virtual] li.fkc-data-table__card');
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeLessThan(60);
  expect(await page.evaluate(() => document.querySelectorAll('*').length)).toBeLessThan(2000);
  await page.evaluate(() => {
    const wrap = document.querySelector<HTMLElement>('.fkc-data-table__cards-wrap[data-fkc-virtual]')!;
    wrap.scrollTop = wrap.scrollHeight;
  });
  await expect(cards.last()).toContainText('Task 10000');
  await expect(cards.last()).toHaveAttribute('aria-posinset', '10000');
});
