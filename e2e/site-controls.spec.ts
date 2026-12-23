import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** W1 — version, system and language controls of the site header (ADR-0009). */

const SITE = 'http://localhost:3200';

test('system control: honest states, ?fw= and the notice, without navigating', async ({ page }) => {
  await page.goto(`${SITE}/docs`);
  await expect(page.getByText('under construction').first()).toHaveCount(0);

  await page.getByRole('button', { name: 'System' }).click();
  await expect(page.getByRole('menuitemradio', { name: /React · stable/ })).toBeVisible();
  await expect(page.getByRole('menuitemradio', { name: /Angular · under construction/ })).toBeVisible();
  await expect(page.getByRole('menuitemradio', { name: /Blazor · under construction/ })).toBeVisible();

  await page.getByRole('menuitemradio', { name: /Angular/ }).click();
  await expect(page).toHaveURL(/\/docs\?fw=angular$/);
  await expect(page.getByRole('status').filter({ hasText: 'Angular is under construction' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'System' })).toContainText('Angular');

  // a radio item keeps the menu open (APG): choosing React clears the parameter and the notice
  await page.getByRole('menuitemradio', { name: /React/ }).click();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(`${SITE}/docs`);
  await expect(page.getByRole('status').filter({ hasText: 'under construction' })).toHaveCount(0);
});

test('the parameter in the link selects the system on load', async ({ page }) => {
  await page.goto(`${SITE}/docs?fw=blazor`);
  await expect(page.getByRole('status').filter({ hasText: 'Blazor is under construction' })).toBeVisible();
});

test('version control says there is no stable release yet', async ({ page }) => {
  // The button needs JavaScript: a click before hydration opens nothing.
  await page.goto(`${SITE}/docs`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Version' }).click();
  await expect(page.getByRole('menuitemradio', { name: /latest \(in development\)/ })).toBeChecked();
  await expect(page.getByRole('menuitem', { name: 'No stable release yet' })).toBeDisabled();
});

test('the header controls fit at 320 px, in Portuguese too, and pass axe', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const url of [`${SITE}/docs`, `${SITE}/pt-AO/docs`]) {
    await page.goto(url);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).include('header').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  }
});
