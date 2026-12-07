import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * T1.12 — the product site: four locales, hreflang, SPA locale switching,
 * the landing, the docs tree and the component pages.
 */

const SITE = 'http://localhost:3200';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const homes = [
  { path: '/', lang: 'en' },
  { path: '/pt-AO', lang: 'pt-AO' }
];

for (const home of homes) {
  test(`site ${home.lang}: lang, skip link, hreflang and axe`, async ({ page }) => {
    await page.goto(`${SITE}${home.path}`);
    await expect(page.locator('html')).toHaveAttribute('lang', home.lang);
    await expect(page.locator('a.site-skip')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(2);
    const hreflangs = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('hreflang')).sort());
    expect(hreflangs).toEqual(['en', 'pt-AO']);

    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target)
      }))
    ).toEqual([]);
  });
}

test('site: language dropdown keeps the page and does not reload', async ({ context, page }) => {
  await page.goto(`${SITE}/pt-AO/docs`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    (window as Window & { __siteMarker?: string }).__siteMarker = 'kept';
  });

  await page.getByRole('button', { name: 'Português (Angola)' }).click();
  await page.getByRole('menuitem', { name: 'English' }).click();
  await expect(page).toHaveURL(`${SITE}/docs`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => (window as Window & { __siteMarker?: string }).__siteMarker)).toBe('kept');

  await expect(page).toHaveTitle(/.+/); // the SPA updates the title after the switch; axe must not run before
  const localeCookie = (await context.cookies(SITE)).find((cookie) => cookie.name === 'fkc-locale');
  expect(localeCookie?.value).toBe('en');

  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
});

test('site: getting started has copyable code and the catalog lists components', async ({ page }) => {
  await page.goto(`${SITE}/docs/getting-started`);
  await expect(page.getByRole('heading', { level: 1, name: 'Getting started' })).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 2, name: '1. Install the packages' })
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy' }).first()).toBeVisible();

  await page.goto(`${SITE}/docs/components`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible();
  await expect(
    page.locator('.site-component-list').filter({ hasText: 'DataTable' })
  ).toHaveCount(1);
  // Helpers documented in a guide (VisuallyHidden, Portal…) are not listed as component pages.
  await expect(
    page.locator('.site-component-list').filter({ hasText: 'VisuallyHidden' })
  ).toHaveCount(0);

  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
});

test('site: landing leads with the quickstart and the measured quality', async ({ page }) => {
  await page.goto(`${SITE}/`);
  await expect(
    page.getByRole('heading', { level: 1, name: /accessible React design system/i })
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Start in 3 steps' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Get started' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Browse components' })).toBeVisible();
});

test('site: the preview renders a live component and the navbar stays sticky', async ({ page }) => {
  // networkidle: WebKit hydrates later; the preview needs the client bundle.
  await page.goto(`${SITE}/docs/components/button`, { waitUntil: 'networkidle' });
  await expect(page.locator('.site-preview__surface').getByRole('button', { name: 'Save changes' })).toBeVisible();
  await expect(page.locator('.site-playground__code')).toHaveCount(0);

  await page.evaluate(() => window.scrollTo(0, 800));
  await page.waitForTimeout(300);
  expect(
    await page.locator('.fkc-navbar').evaluate((element) => Math.round(element.getBoundingClientRect().top))
  ).toBe(0);
});

test('site: the docs sidebar follows the scroll and component pages work', async ({ page }) => {
  await page.goto(`${SITE}/docs/css`);
  await expect(page.getByRole('heading', { level: 1, name: 'CSS and themes' })).toBeVisible();
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await page.evaluate(() => document.getElementById('themes')?.scrollIntoView());
  await expect(toc.locator('a[href="#themes"]')).toHaveAttribute('aria-current', 'location');

  await page.goto(`${SITE}/docs/components`);
  await page.locator('.site-component-list').getByRole('link', { name: /DataTable/ }).click();
  await expect(page).toHaveURL(`${SITE}/docs/components/data-table`);
  await expect(page.getByRole('heading', { level: 1, name: 'DataTable' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Preview' })).toBeVisible();
  await expect(page.locator('.site-preview .fkc-data-table').first()).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
});

test('site: a component page lists the real API in tabs, whole tables with no pagination (generated)', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/select`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'How to use' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Live example' })).toHaveCount(0);
  // the API is one chapter per tab; the default tab is Props and its table is shown whole
  const tabs = page.getByRole('tablist', { name: 'Select API' });
  await expect(tabs.getByRole('tab', { name: /^Props/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel').getByRole('table').first().getByRole('row').nth(1)).toBeVisible();
  await expect(page.locator('.site-docs-content').getByRole('navigation', { name: 'Pagination' })).toHaveCount(0);
  await tabs.getByRole('tab', { name: /^Events/ }).click();
  await expect(page.getByRole('table', { name: 'Select events' }).getByRole('row', { name: /^onChange/ })).toBeVisible();
  await tabs.getByRole('tab', { name: 'CSS' }).click();
  await expect(page.getByText('.fkc-select').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('site: component pages render the behavior and accessibility rules from the spec in tabs', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/dialog`, { waitUntil: 'networkidle' });
  const tabs = page.getByRole('tablist', { name: 'Dialog API' });
  await tabs.getByRole('tab', { name: 'Behavior' }).click();
  const behavior = page.locator('#api').getByRole('tabpanel').first().locator('li');
  expect(await behavior.count()).toBeGreaterThan(5);
  expect(await page.locator('#api').getByRole('tabpanel').first().textContent()).not.toContain('**');
  await tabs.getByRole('tab', { name: 'Accessibility' }).click();
  expect(await page.locator('#api').getByRole('tabpanel').first().locator('li').count()).toBeGreaterThan(1);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

test('site: the static HTML carries the right lang before any JavaScript runs (P8)', async ({ request }) => {
  const expected: Record<string, string> = {
    '/': 'en',
    '/docs': 'en',
    '/pt-AO': 'pt-AO',
    '/pt-AO/docs/components/select': 'pt-AO'
  };
  for (const [route, lang] of Object.entries(expected)) {
    const html = await (await request.get(`${SITE}${route}`)).text();
    expect(html, route).toContain(`<html lang="${lang}"`);
  }
});

test('site: lang stays correct after hydration and follows the SPA language switch', async ({ page }) => {
  await page.goto(`${SITE}/pt-AO/docs`, { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-AO');
  await page.getByRole('button', { name: 'Português (Angola)' }).click();
  await page.getByRole('menuitem', { name: 'English' }).click();
  await expect(page).toHaveURL(`${SITE}/docs`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('site: components on localized pages use the language packs (T3.7)', async ({ page }) => {
  const nav = { '/pt-AO': 'Paginação', '': 'Pagination' };
  for (const [prefix, name] of Object.entries(nav)) {
    await page.goto(`${SITE}${prefix}/docs/components/pagination`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('navigation', { name, exact: true }).first()).toBeVisible();
  }
});

test('site: the theme toggle still wins over the provider (dark stays dark after navigation)', async ({ page }) => {
  await page.goto(`${SITE}/docs`, { waitUntil: 'networkidle' });
  await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Theme' }).click();
  await page.getByRole('menuitemradio', { name: /dark/i }).or(page.getByRole('menuitem', { name: /dark/i })).first().click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await page.getByRole('link', { name: 'Components' }).first().click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
});

test('site: the right rail lists Preview, the configuration groups and API', async ({ page }) => {
  await page.goto(`${SITE}/docs/components/accordion`, { waitUntil: 'networkidle' });
  const rail = page.getByRole('navigation', { name: 'On this page' });
  for (const title of ['Preview', 'Types', 'States', 'API']) {
    await expect(rail.getByRole('link', { name: title, exact: true })).toBeVisible();
  }
  for (const gone of ['Live example', 'How to use']) {
    await expect(rail.getByRole('link', { name: gone, exact: true })).toHaveCount(0);
  }
  // Usage and the examples list are replaced by the configuration groups
  await expect(rail.getByRole('link', { name: 'Usage', exact: true })).toHaveCount(0);
  await expect(page.locator('#usage, #examples')).toHaveCount(0);
  await rail.getByRole('link', { name: 'States', exact: true }).click();
  await expect(page.locator('#config-states')).toBeInViewport();
});
