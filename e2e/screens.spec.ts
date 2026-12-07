import { test, expect } from '@playwright/test';

/**
 * T9.7 preview — the five front screens: login, dashboard, crud-list,
 * settings and error (the workspace routes cover the middle three).
 */

test('login: validates the fields and enters the workspace without a reload', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in to Apollo' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign in' }).click();
  // The message shows under the field and, as a link to it, in the error summary.
  await expect(page.getByText('Enter a valid email', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Email — Enter a valid email' })).toBeVisible();

  await page.getByLabel('Email').fill('ada@example.com');
  await page.locator('input[type="password"]').fill('forgekc');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/workspace$/);
  await expect(page.getByText('Welcome back')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
});

test('error: the error screen offers a reload and a way home', async ({ page }) => {
  await page.goto('/error');
  await expect(page.getByText('This page crashed')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reload the page' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to the workspace' })).toBeVisible();
});

test('not found: unknown routes render the 404 screen inside the shell', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Go home' }).click();
  await expect(page).toHaveURL(/\/$/);
});
