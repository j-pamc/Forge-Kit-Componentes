import { test, expect } from '@playwright/test';

/**
 * T8.7 (G4) — the internal app: AppShell + Navbar + Sidebar + AutoBreadcrumb +
 * Resizable + DataTable, with the P12 shortcuts live.
 */

test('workspace: shell, sidebar and breadcrumb navigation stay in the SPA', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await page.getByRole('link', { name: 'Workspace', exact: true }).click();
  await expect(page).toHaveURL(/\/workspace$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();

  const sidebar = page.getByRole('navigation', { name: 'Sidebar navigation' });
  await expect(sidebar.getByRole('link', { name: 'Overview' })).toHaveAttribute(
    'aria-current',
    'page'
  );

  await sidebar.getByRole('link', { name: 'Tasks' }).click();
  await expect(page).toHaveURL(/\/workspace\/tasks$/);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Tasks');
  await expect(sidebar.getByRole('link', { name: 'Tasks' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(page.getByRole('grid', { name: 'Workspace tasks' })).toBeVisible();
});

test('workspace: select a task and resize the split with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/workspace/tasks');

  await page.getByRole('radio', { name: 'Select row 1' }).check();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Ship the workspace shell' })
  ).toBeVisible();

  const separator = page.getByRole('separator', {
    name: 'Resize the task list and details'
  });
  await expect(separator).toHaveAttribute('aria-valuenow', '58');
  await separator.focus();
  await page.keyboard.press('ArrowRight');
  await expect(separator).toHaveAttribute('aria-valuenow', '60');
  await expect(page.getByRole('grid', { name: 'Workspace tasks' })).toBeVisible();
});

test('workspace: Mod+\\ collapses the sidebar and F8 focuses the toast region', async ({ page }) => {
  await page.goto('/workspace');

  const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');

  await page.keyboard.down('Control');
  await page.keyboard.press('\\');
  await page.keyboard.up('Control');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await page.keyboard.press('F8');
  await expect(page.getByRole('region', { name: 'Notifications' })).toBeFocused();
});

test('workspace: create a task from the list toolbar', async ({ page }) => {
  await page.goto('/workspace/tasks', { waitUntil: 'networkidle' });

  await page.getByRole('button', { name: 'New task' }).click();
  const dialog = page.getByRole('dialog', { name: 'New task' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Task title').fill('Write the release notes');
  await dialog.getByRole('combobox', { name: 'Status' }).click();
  await page.getByRole('option', { name: 'Done' }).click();
  await dialog.getByRole('button', { name: 'Create task' }).click();

  await expect(page.getByText('Task created')).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Write the release notes' })
  ).toBeVisible();
});

test('workspace: edit and delete a task from the detail pane', async ({ page }) => {
  await page.goto('/workspace/tasks');
  await page.getByRole('radio', { name: 'Select row 1' }).check();

  await page.getByRole('button', { name: 'Edit task' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit task' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Task title').fill('Ship the shell and docs');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Ship the shell and docs' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Delete task' }).click();
  await expect(page.getByRole('alertdialog', { name: 'Delete task?' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Task deleted')).toBeVisible();
  await expect(page.getByText('Select a task')).toBeVisible();
});

test('workspace: the collapsed sidebar is an icon rail (footer text takes no room, no horizontal scroll)', async ({ page }) => {
  await page.goto('/workspace', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Toggle sidebar' }).click();
  const sidebar = page.locator('.fkc-sidebar[data-fkc-collapsed]');
  await expect(sidebar).toBeVisible();
  const footerWidth = await sidebar.locator('.fkc-sidebar__footer').evaluate((el) => el.getBoundingClientRect().width);
  expect(footerWidth).toBeLessThanOrEqual(1);
  const railWidth = await sidebar.evaluate((el) => el.getBoundingClientRect().width);
  expect(railWidth).toBeLessThan(120);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
