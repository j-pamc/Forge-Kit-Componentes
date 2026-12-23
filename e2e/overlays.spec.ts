import { test, expect } from '@playwright/test';

/** A5: nested overlays — layering, Escape order, focus return, scroll lock, viewport containment. */

test('Select inside Drawer: Escape closes the list first, then the drawer; focus returns to the opener', async ({ page }) => {
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  const opener = page.getByRole('button', { name: 'Open filters' });
  await opener.click();
  const drawer = page.getByRole('dialog', { name: 'Filters' });
  await drawer.locator('.fkc-select__trigger').click();
  await expect(drawer.getByRole('listbox')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(drawer.getByRole('listbox')).toBeHidden();
  await expect(drawer).toBeVisible();
  await expect(drawer.locator('.fkc-select__trigger')).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
});

test('Drawer locks page scroll while open and restores it afterwards', async ({ page }) => {
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  const before = await page.evaluate(() => getComputedStyle(document.documentElement).overflow + '|' + getComputedStyle(document.body).overflow);
  await page.getByRole('button', { name: 'Open filters' }).click();
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  const y = await page.evaluate(() => scrollY);
  await page.mouse.move(5, 300);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeHidden();
  const after = await page.evaluate(() => getComputedStyle(document.documentElement).overflow + '|' + getComputedStyle(document.body).overflow);
  expect(after).toBe(before);
});

test('dirty Dialog: Escape opens a confirmation stacked above it; Escape on it keeps the dialog', async ({ page }) => {
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Edit project', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit project' });
  await dialog.getByRole('textbox').fill('Changed');
  await page.keyboard.press('Escape');
  const confirm = page.getByRole('alertdialog');
  await expect(confirm).toBeVisible();
  const z = await page.evaluate(() => {
    const top = document.querySelector('dialog[open][role=alertdialog], [role=alertdialog]') as HTMLElement | null;
    return top ? top.matches(':modal') : null;
  });
  expect(z).toBe(true);
  await page.keyboard.press('Escape');
  await expect(confirm).toBeHidden();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox')).toHaveValue('Changed');
});

test('Select list inside Drawer stays inside the viewport on a short, narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 480 });
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Open filters' }).click();
  const drawer = page.getByRole('dialog', { name: 'Filters' });
  await drawer.locator('.fkc-select__trigger').click();
  const list = drawer.getByRole('listbox');
  await expect(list).toBeVisible();
  // Measured once the opening animation, which moves and scales the list, has finished.
  await list.evaluate(async (node) => {
    const running = document.getAnimations().filter((a) => a.effect instanceof KeyframeEffect && a.effect.target?.contains(node));
    await Promise.allSettled(running.map((animation) => animation.finished));
  });
  const box = (await list.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width).toBeLessThanOrEqual(361);
  expect(box.y).toBeGreaterThanOrEqual(-1);
  expect(box.y + box.height).toBeLessThanOrEqual(481);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('Popover closes with Escape and returns focus to its trigger', async ({ page, browserName }) => {
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  const trigger = page.getByRole('button', { name: 'Popover', exact: true });
  if (browserName === 'webkit') await trigger.focus(); // Safari does not focus buttons on click
  await trigger.click();
  await expect(page.getByRole('dialog', { name: 'Members' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Members' })).toBeHidden();
  await expect(trigger).toBeFocused();
});
