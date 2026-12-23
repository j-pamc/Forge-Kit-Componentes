import { test, expect } from '@playwright/test';
import { slug } from './catalog';

/**
 * TASK-066: visual regression for the components that carry the most layout and
 * theming risk. Two combinations cover the matrix the audit asks for:
 * light/LTR at 1440 px and dark/RTL at 320 px. Baselines are Chromium-only because
 * the font raster differs between engines; the layout sweep covers WebKit separately.
 */
const SITE = 'http://localhost:3200';

const COMPONENTS = [
  'Button',
  'Input',
  'Select',
  'Dialog',
  'Menu',
  'Popover',
  'DataTable',
  'Scheduler',
  'Gantt',
  'Kanban',
  'Tree',
  'Form',
  'FormField',
  'Alert',
  'Toast',
  'Tabs',
  'Sidebar',
  'Pagination',
  'Slider',
  'Stepper',
  'Flow',
  'Pipeline'
] as const;

const VARIANTS = [
  { id: 'light-1440', dir: 'ltr', mode: 'light', width: 1440, height: 1000 },
  { id: 'dark-rtl-320', dir: 'rtl', mode: 'dark', width: 320, height: 800 }
] as const;

for (const name of COMPONENTS) {
  for (const variant of VARIANTS) {
    test(`visual ${name} ${variant.id}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'visual baselines are Chromium-only');
      await page.setViewportSize({ width: variant.width, height: variant.height });
      await page.goto(`${SITE}/docs/components/${slug(name)}`, { waitUntil: 'networkidle' });
      await page.evaluate(
        ({ dir, mode }) => {
          document.documentElement.dir = dir;
          document.documentElement.setAttribute('data-mode', mode);
        },
        variant
      );
      // Let the theme and direction recalc before the screenshot is sampled.
      await page.waitForTimeout(350);
      const preview = page.locator('#preview');
      await expect(preview).toBeVisible();
      await expect(preview).toHaveScreenshot(`components/${slug(name)}-${variant.id}.png`, {
        animations: 'disabled',
        caret: 'hide',
        maxDiffPixelRatio: 0.01
      });
    });
  }
}

test('visual: the translated install guide', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'visual baselines are Chromium-only');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${SITE}/pt-AO/docs/install`, { waitUntil: 'networkidle' });
  await expect(page.locator('article').first()).toBeVisible();
  await expect(page.locator('article').first()).toHaveScreenshot('guides/install-pt-1440.png', {
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixelRatio: 0.01
  });
});

test('visual: the live card of the home page', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'visual baselines are Chromium-only');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(SITE, { waitUntil: 'networkidle' });
  const card = page.locator('.landing-hero-card').first();
  await expect(card).toBeVisible();
  await expect(card).toHaveScreenshot('guides/landing-card-1440.png', {
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixelRatio: 0.01
  });
});

test('visual: the demo workspace header on a phone', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'visual baselines are Chromium-only');
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/workspace', { waitUntil: 'networkidle' });
  const header = page.locator('.fkc-app-shell__header');
  await expect(header).toBeVisible();
  await expect(header).toHaveScreenshot('guides/demo-header-390.png', {
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixelRatio: 0.01
  });
});
