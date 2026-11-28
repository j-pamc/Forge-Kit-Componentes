import { test, expect, type Page } from '@playwright/test';

/**
 * SPA invariant — ADR-0004, rule 3: no internal navigation reloads the document.
 * Persistent count in sessionStorage (survives reloads — a real reload would be counted).
 */
async function armReloadCounter(page: Page) {
  await page.addInitScript(() => {
    window.addEventListener('beforeunload', () => {
      const n = Number(sessionStorage.getItem('__unloads') ?? '0');
      sessionStorage.setItem('__unloads', String(n + 1));
    });
  });
}

const unloads = (page: Page) =>
  page.evaluate(() => Number(sessionStorage.getItem('__unloads') ?? '0'));

test.beforeEach(async ({ page }) => {
  await armReloadCounter(page);
});

test('internal navigation does not reload the document', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('heading', { name: 'About Apollo' })).toBeVisible();
  expect(await unloads(page)).toBe(0);

  await page.getByRole('link', { name: 'Back to the workspace' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: /Plan, track and ship/ })).toBeVisible();
  expect(await unloads(page)).toBe(0);

  // Not even a reload (F5) happened
  const navType = await page.evaluate(
    () => performance.getEntriesByType('navigation')[0]?.type
  );
  expect(navType).toBe('navigate');
});

test('theme toggle is local: no navigation, attribute changes', async ({ page }) => {
  await page.goto('/');
  const url = page.url();
  await page.getByRole('button', { name: /mode/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  expect(page.url()).toBe(url);
  expect(await unloads(page)).toBe(0);
});

test('stored theme is applied to the first document (no flash)', async ({ context, page }) => {
  await context.addCookies([{ name: 'fkc-mode', value: 'dark', url: 'http://localhost:3100' }]);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await expect(page.getByRole('button', { name: /mode/i })).toHaveText(/dark mode/i);
});

test('local state (counter) updates without navigation', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: /Saved views/ });
  await button.click();
  await button.click();
  await expect(button).toHaveText(/Saved views: 2/);
  expect(await unloads(page)).toBe(0);
});
