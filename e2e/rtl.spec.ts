import { test, expect } from '@playwright/test';

/** Audit A10: the product keeps working with dir="rtl" (set on <html> after load). */

const DEMO = 'http://localhost:3100';
const SITE = 'http://localhost:3200';

async function goRtl(page: import('@playwright/test').Page, url: string) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
}

for (const width of [360, 1440]) {
  for (const url of [`${DEMO}/showcase`, `${DEMO}/workspace/tasks`, `${SITE}/`, `${SITE}/docs/components/date-picker`]) {
    test(`rtl: no horizontal page scroll at ${width}px: ${url}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await goRtl(page, url);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { timeout: 3000 })
        .toBeLessThanOrEqual(0);
    });
  }
}

test('rtl: a Select list lines up with its field', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await goRtl(page, `${DEMO}/showcase`);
  const select = page.getByRole('combobox', { name: 'Priority' });
  await select.scrollIntoViewIfNeeded();
  await select.click();
  await expect(page.locator('.fkc-select__list')).toBeVisible();
  await page.waitForTimeout(300);
  const edges = await page.evaluate(() => {
    const wrap = document.querySelector('[role=combobox][aria-expanded=true]')!.closest('.fkc-select__wrap')!.getBoundingClientRect();
    const list = document.querySelector('.fkc-select__list')!.getBoundingClientRect();
    return { left: Math.abs(list.left - wrap.left), right: Math.abs(list.right - wrap.right) };
  });
  expect(edges.left).toBeLessThan(2);
  expect(edges.right).toBeLessThan(2);
});

test('rtl: Tabs move with the reversed arrow keys', async ({ page }) => {
  await goRtl(page, `${DEMO}/showcase`);
  const tabs = page.getByRole('tab');
  const first = tabs.first();
  await first.focus();
  await page.keyboard.press('ArrowLeft'); // RTL: left is "next"
  await expect(tabs.nth(1)).toBeFocused();
});
