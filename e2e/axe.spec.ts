import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Automatic a11y in a real browser.
 * axe-core/@axe-core/playwright: MPL-2.0, tests only, unmodified (T0.9).
 */

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('home: axe with no WCAG 2.2 AA violations', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target)
    }))
  ).toEqual([]);
});

test('About page: axe with no WCAG 2.2 AA violations', async ({ page }) => {
  await page.goto('/about');
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((v) => ({ id: v.id, impact: v.impact }))
  ).toEqual([]);
});

test('Showcase page: axe with no WCAG 2.2 AA violations', async ({ page }) => {
  await page.goto('/showcase');
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target)
    }))
  ).toEqual([]);
});

test('Showcase in dark mode: axe with no WCAG 2.2 AA violations', async ({ context, page }) => {
  await context.addCookies([{ name: 'fkc-mode', value: 'dark', url: 'http://localhost:3100' }]);
  await page.goto('/showcase');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target)
    }))
  ).toEqual([]);
});

test('Workspace in the shell: axe with no WCAG 2.2 AA violations', async ({ page }) => {
  await page.goto('/workspace/tasks');
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target)
    }))
  ).toEqual([]);
});

test('Login screen: axe with no WCAG 2.2 AA violations', async ({ page }) => {
  await page.goto('/login');
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target)
    }))
  ).toEqual([]);
});

test('Error screen: axe with no WCAG 2.2 AA violations', async ({ page }) => {
  await page.goto('/error');
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target)
    }))
  ).toEqual([]);
});
