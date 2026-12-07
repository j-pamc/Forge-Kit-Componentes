import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** W2 and W3 — the navigation model and the component page anatomy. */

const SITE = 'http://localhost:3200';

test('the docs menu follows the model: sections in order, every page reachable', async ({ page }) => {
  await page.goto(`${SITE}/docs`);
  const sidebar = page.locator('.site-docs-sidebar').first();
  const headings = await sidebar.locator('.fkc-sidebar__section-label').allTextContents();
  const wanted = ['Getting started', 'Guides', 'Customize', 'Layout', 'Content', 'Forms', 'Components', 'Templates', 'Helpers', 'Reference'];
  const positions = wanted.map((title) => headings.findIndex((text) => text.trim() === title));
  expect(positions.every((index) => index >= 0)).toBe(true);
  expect([...positions].sort((a, b) => a - b)).toEqual(positions);
});

test('the new pages are in the menu and open inside the SPA', async ({ page }) => {
  await page.goto(`${SITE}/docs`);
  for (const name of ['Helpers', 'Forms overview', 'Contribute']) {
    await page.locator('.site-docs-sidebar').first().getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  }
});

test('a component page shows the meta bar and an accessibility callout', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/dialog`);
  const meta = page.getByRole('group', { name: 'Component facts' }).or(page.locator('dl.site-meta'));
  await expect(meta.getByText('fkc.components')).toBeVisible();
  await expect(meta.getByText('@forgekc/react')).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Accessibility notes' })).toBeVisible();
});

test('the meta bar and callout fit at 320 px and pass axe', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`${SITE}/docs/components/dialog`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const results = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test('the Charts page names its subpath entry, draws real charts and stays inside 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`${SITE}/docs/components/charts`);
  await expect(page.locator('dl.site-meta').getByText('@forgekc/react/charts')).toBeVisible();
  await expect(page.locator('main svg[role="group"]').first()).toBeVisible();
  expect(await page.locator('main [role="img"][aria-label]').count()).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const results = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test('the Kanban and Gantt pages name the planning entry, draw their examples and stay inside 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  // the form buttons of a family fade between states; measure contrast once they are still
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const name of ['kanban', 'gantt']) {
    await page.goto(`${SITE}/docs/components/${name}`);
    await expect(page.locator('dl.site-meta').getByText('@forgekc/react/planning')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${name} ${v.id}: ${v.nodes.length}`)).toEqual([]);
  }
  await page.goto(`${SITE}/docs/components/kanban`);
  await expect(page.locator('main .fkc-kanban').first()).toBeVisible();
});

test('the diagram pages name the diagrams entry, draw their examples and stay inside 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  // the form buttons of a family fade between states; measure contrast once they are still
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const name of ['diagram', 'org-chart', 'mind-map', 'pipeline']) {
    await page.goto(`${SITE}/docs/components/${name}`);
    await expect(page.locator('dl.site-meta').getByText('@forgekc/react/diagrams')).toBeVisible();
    await expect(page.locator('main svg.fkc-diagram__svg').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${name} ${v.id}: ${v.nodes.length}`)).toEqual([]);
  }
});

test('the flowchart and bpmn pages name the diagrams entry, draw their examples and stay inside 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  // the form buttons of a family fade between states; measure contrast once they are still
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const name of ['flowchart', 'bpmn', 'flow-editor']) {
    await page.goto(`${SITE}/docs/components/${name}`);
    await expect(page.locator('dl.site-meta').getByText('@forgekc/react/diagrams')).toBeVisible();
    // The editor mode lives in its own entry and its snippet says where to import it from.
    if (name === 'flow-editor') await expect(page.locator('main').getByText("from '@forgekc/react/flow-editor'").first()).toBeVisible();
    await expect(page.locator('main svg.fkc-diagram__svg').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${name} ${v.id}: ${v.nodes.length}`)).toEqual([]);
  }
});

test('on a phone the docs menu is a closed drawer that opens and closes after choosing a page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${SITE}/docs/components/charts`, { waitUntil: 'networkidle' });
  const toggle = page.getByRole('button', { name: 'Menu', exact: true });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  await drawer.getByRole('link', { name: 'Carousel', exact: true }).click();
  await expect(page).toHaveURL(/\/docs\/components\/carousel$/);
  await expect(drawer).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('a visit on a wide screen shows the docs menu inline and leaves no drawer open on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${SITE}/docs/components/charts`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('navigation', { name: 'Documentation menu' })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toHaveAttribute('aria-expanded', 'false');
});

test('the flow editor page edits a flow with the keyboard and the buttons', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/flow-editor`, { waitUntil: 'networkidle' });
  const editor = page.locator('.fkc-flow-editor').first();
  await expect(editor).toBeVisible();
  const nodes = editor.locator('.fkc-diagram__node');
  const before = await nodes.count();
  await editor.getByRole('button', { name: 'Add step' }).click();
  await expect(nodes).toHaveCount(before + 1);
  await expect(editor.getByLabel('Label', { exact: true })).toBeFocused();
  await editor.getByRole('button', { name: 'Undo' }).click();
  await expect(nodes).toHaveCount(before);
  await editor.getByRole('button', { name: 'Redo' }).click();
  await expect(nodes).toHaveCount(before + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('the forms of one component share one page: the old URL lands on its section', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/split-button`);
  await expect(page).toHaveURL(/\/docs\/components\/button#split-button$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
  await expect(page.locator('main').getByRole('heading', { name: 'Split button', exact: true })).toBeVisible();
  // the sidebar lists the component once, not each form
  const sidebar = page.locator('.site-docs-sidebar');
  await expect(sidebar.getByRole('link', { name: 'Button', exact: true })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'SplitButton', exact: true })).toHaveCount(0);
  await page.goto(`${SITE}/pt-AO/docs/components/calendar`);
  await expect(page).toHaveURL(/\/pt-AO\/docs\/components\/date-picker#inline$/);
});
