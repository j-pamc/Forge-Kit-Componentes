import { test, expect } from '@playwright/test';

/**
 * T6.13 (G3) — the real app: one screen built from batches T6.1 to T6.12,
 * driven the way a keyboard user would drive it.
 */

test('demo: skip link is the first tab stop and focuses the main landmark', async ({ page, browserName }) => {
  // Safari only tabs to form controls unless the user enables "Press Tab to highlight each item".
  test.skip(browserName === 'webkit', 'Tab does not reach links in default Safari settings');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await skip.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('showcase: SPA navigation, dialog, toast, tabs, pagination and context menu', async ({
  page
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Components' }).click();
  await expect(page).toHaveURL(/\/showcase/);
  await expect(page.getByRole('heading', { level: 1, name: /project workspace/i })).toBeVisible();

  // Dialog (native modal): opens, Escape closes it through the layer stack
  await page.getByRole('button', { name: 'Edit project', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Edit project' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Edit project' })).toBeHidden();

  // Toast: success feedback appears in the live region and auto-closes later
  await page.getByRole('button', { name: 'Notify success' }).click();
  await expect(page.getByText('Project saved')).toBeVisible();

  // Tabs: switching activates the panel (auto activation)
  await page.getByRole('tab', { name: /Activity/ }).click();
  await expect(page.getByRole('tab', { name: /Activity/ })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await expect(page.getByRole('heading', { level: 2, name: 'Activity' })).toBeVisible();

  // Pagination: the window updates and the current page is announced
  await page.getByRole('button', { name: 'Page 4 of 6' }).click();
  await expect(page.getByRole('button', { name: 'Page 4 of 6' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(page.locator('.fkc-pagination__status')).toHaveText('Page 4 of 6');

  // Context menu through the keyboard path (Shift+F10) — never the only path
  await page.getByRole('button', { name: 'Open board' }).focus();
  await page.keyboard.press('Shift+F10');
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();

  // confirm() API: alert dialog for the irreversible action
  await page.getByRole('button', { name: 'Archive…' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByText('Archived', { exact: true })).toBeVisible();
});

test('showcase: filters drawer is wide and its Select opens inside the dialog', async ({ page }) => {
  await page.goto('/showcase');
  await page.getByRole('button', { name: 'Open filters' }).click();

  const drawer = page.getByRole('dialog', { name: 'Filters' });
  await expect(drawer).toBeVisible();
  const box = await drawer.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(400);

  await drawer.locator('.fkc-select__trigger').click();
  await expect(drawer.getByRole('listbox')).toBeVisible();
});

test('showcase: DataTable grid moves with the keyboard and selects rows', async ({ page }) => {
  await page.goto('/showcase');
  const grid = page.getByRole('grid', { name: 'Tasks' });
  const nameCell = (row: number) =>
    grid.locator('tbody tr').nth(row).locator('td[data-fkc-col-index="1"]');

  await nameCell(0).click();
  await expect(nameCell(0)).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(nameCell(1)).toBeFocused();

  await page.keyboard.press(' ');
  await expect(grid.locator('tbody tr').nth(1)).toHaveAttribute('aria-selected', 'true');
  const status = page.locator('.fkc-data-table__selection [role="status"]');
  await expect(status).toHaveText('1 selected');

  await page.keyboard.press('Control+a');
  await expect(status).toHaveText('3 selected');

  await page.keyboard.press('Enter');
  await expect(page.getByText('Opened T-102')).toBeVisible();

  const titleCell = (row: number) =>
    grid.locator('tbody tr').nth(row).locator('td[data-fkc-col-index="2"]');
  await titleCell(0).dblclick();
  const editor = page.getByLabel('Edit Task');
  await editor.fill('Ship the date kit v2');
  await editor.press('Enter');
  await expect(titleCell(0)).toHaveText('Ship the date kit v2');
});

test('showcase: DataTable expands, runs a row action and a bulk action', async ({ page }) => {
  await page.goto('/showcase');
  const grid = page.getByRole('grid', { name: 'Tasks' });

  await page.getByRole('button', { name: 'Expand row 1' }).click();
  const detail = page.getByRole('region', { name: 'Row details' });
  await expect(detail).toContainText('Ship the date kit');
  await page.getByRole('button', { name: 'Collapse row 1' }).click();
  await expect(detail).toHaveCount(0);

  await page.getByRole('button', { name: 'Row actions 1' }).click();
  await page.getByRole('menuitem', { name: 'Open' }).click();
  await expect(page.getByText('Opened T-101')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Select row 1' }).check();
  await page.getByRole('button', { name: 'Archive selected' }).click();
  await expect(page.getByText('1 tasks archived')).toBeVisible();

  await page.getByRole('button', { name: 'Row actions 1' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.getByRole('alertdialog', { name: 'Delete task?' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Task deleted')).toBeVisible();
  await expect(grid.locator('tbody tr').filter({ hasText: 'T-101' })).toHaveCount(0);
});

test('showcase: DataTable shows no results and clears back to the rows', async ({ page }) => {
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  const table = page.locator('.fkc-data-table');
  // Text typed before React hydrates the page is replaced by the controlled value: retry until it sticks.
  await expect(async () => {
    await table.getByLabel('Search').fill('zzz');
    await expect(page.getByText('No results')).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(page.getByRole('grid', { name: 'Tasks' })).toHaveCount(0);
  await table.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('grid', { name: 'Tasks' })).toBeVisible();
});

test('showcase: form validation shows the summary and the success toast', async ({ page }) => {
  await page.goto('/showcase');
  await page.getByRole('button', { name: 'Create project' }).click();
  // first attempt: no registered errors yet → onSubmit runs and arms validation
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.locator('.fkc-form__summary')).toBeVisible(); // form error summary
  await expect(page.getByText('Project name is required').first()).toBeVisible();

  await page.locator('.fkc-form').getByLabel('Project name').fill('Apollo');
  // users click the label/indicator (the native input sits under it, by design)
  await page.getByText('I accept the contribution terms').click();
  await expect(
    page.getByRole('checkbox', { name: /accept the contribution terms/i })
  ).toBeChecked();
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByText('Project created')).toBeVisible();
});
