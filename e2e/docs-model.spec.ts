import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** W2 and W3 — the navigation model and the component page anatomy. */

const SITE = 'http://localhost:3200';

test('the docs menu follows the model: sections in order, every page reachable', async ({ page }) => {
  await page.goto(`${SITE}/docs`);
  const sidebar = page.locator('.site-docs-sidebar').first();
  const headings = await sidebar.locator('.site-docs-nav-heading').allTextContents();
  const wanted = ['Getting started', 'Guides', 'Customize', 'Layout', 'Content', 'Forms', 'Components', 'Helpers', 'Reference'];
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

test('the Sparkline page renders a named image', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/sparkline`);
  await expect(page.locator('main svg.fkc-sparkline[role="img"]').first()).toHaveAttribute('aria-label', /values, from/);
  await expect(page.locator('dl.site-meta').getByText('@forgekc/react/charts')).toBeVisible();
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
    await expect(page.locator('dl.site-meta').getByText(name === 'flow-editor' ? '@forgekc/react/flow-editor' : '@forgekc/react/diagrams')).toBeVisible();
    await expect(page.locator('main svg.fkc-diagram__svg').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${name} ${v.id}: ${v.nodes.length}`)).toEqual([]);
  }
});

test('the docs sidebar is a closed toggle on a phone, opens, and closes after choosing a page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${SITE}/docs/components/charts`);
  const menu = page.locator('details.site-docs-mobile');
  await expect(menu).not.toHaveAttribute('open', '');
  await menu.locator(':scope > summary').click();
  await expect(menu).toHaveAttribute('open', '');
  await menu.getByRole('link', { name: 'Carousel', exact: true }).click();
  await expect(page).toHaveURL(/\/docs\/components\/carousel$/);
  await expect(menu).not.toHaveAttribute('open', '');
});

test('a visit on a wide screen does not leave the phone menu open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${SITE}/docs/components/charts`);
  await expect(page.locator('details.site-docs-mobile')).toHaveAttribute('open', '');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await expect(page.locator('details.site-docs-mobile')).not.toHaveAttribute('open', '');
});

test('the flow editor page edits a flow with the keyboard and the buttons', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/flow-editor`);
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

test('the forms of one component share one page: the old URL redirects and each form is chosen on the page', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/split-button`);
  await expect(page).toHaveURL(/\/docs\/components\/button\?c=SplitButton$/);
  await expect(page.getByRole('heading', { level: 1, name: 'SplitButton' })).toBeVisible();
  const forms = page.getByRole('group', { name: /forms of the same component/ });
  await expect(forms.getByRole('button', { name: 'SplitButton' })).toHaveAttribute('aria-pressed', 'true');
  await forms.getByRole('button', { name: 'ButtonGroup' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'ButtonGroup' })).toBeVisible();
  await expect(page).toHaveURL(/\?c=ButtonGroup$/);
  // the sidebar lists the family once, not each form
  const sidebar = page.locator('.site-docs-sidebar');
  await expect(sidebar.getByRole('link', { name: 'Buttons', exact: true })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'SplitButton', exact: true })).toHaveCount(0);
  await page.goto(`${SITE}/pt-AO/docs/components/calendar`);
  await expect(page).toHaveURL(/\/pt-AO\/docs\/components\/date-picker\?c=Calendar$/);
});
