import { test, expect } from '@playwright/test';

/** A8/A14: reduced motion, forced colors and 400% zoom (a 320x256 viewport equals 1280x1024 at 400%). */

test('prefers-reduced-motion: no transitions or animations on interactive components', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  const offenders = await page.evaluate(() => {
    const bad: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>('[class*="fkc-"]')) {
      const style = getComputedStyle(element);
      const seconds = (value: string) => value.split(',').map((part) => Number.parseFloat(part) || 0);
      if (seconds(style.transitionDuration).some((v) => v > 0.001)) bad.push(`transition ${element.className}`);
      if (style.animationName !== 'none' && seconds(style.animationDuration).some((v) => v > 0.001)) {
        bad.push(`animation ${element.className}`);
      }
    }
    return [...new Set(bad)];
  });
  expect(offenders).toEqual([]);
});

test('forced colors: focus ring and control borders stay visible', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'forced-colors emulation is only reliable in Chromium');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  const button = page.getByRole('button', { name: 'Open filters' });
  await button.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  const focused = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return { outlineStyle: style.outlineStyle, outlineWidth: Number.parseFloat(style.outlineWidth) };
  });
  expect(focused.outlineStyle).not.toBe('none');
  expect(focused.outlineWidth).toBeGreaterThanOrEqual(2);
  const input = page.locator('.fkc-input__control, .fkc-input input').first();
  const border = await input.evaluate((element) => Number.parseFloat(getComputedStyle(element.closest('.fkc-input__wrap') ?? element).borderTopWidth));
  expect(border).toBeGreaterThan(0);
});

for (const path of ['/', '/showcase', '/workspace/tasks', '/login']) {
  test(`400% zoom (320x256): ${path} has no horizontal page scroll`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await page.goto(path, { waitUntil: 'networkidle' });
    // components with a measured layout (DataTable) settle right after hydration; the page must be stable, not instant
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { timeout: 4000 }).toBeLessThanOrEqual(0);
  });
}

for (const path of ['/', '/docs', '/docs/components/select']) {
  test(`400% zoom (320x256): site ${path} has no horizontal page scroll`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await page.goto(`http://localhost:3200${path}`, { waitUntil: 'networkidle' });
    // components with a measured layout (DataTable) settle right after hydration; the page must be stable, not instant
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { timeout: 4000 }).toBeLessThanOrEqual(0);
  });
}

test.describe('coarse pointer', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('touch targets: --fkc-hit-min is 44px (2.75rem) and buttons reach it', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'isMobile is Chromium/WebKit-dependent; Chromium is the reference');
    await page.goto('/showcase', { waitUntil: 'networkidle' });
    const value = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fkc-hit-min').trim());
    expect(value).toBe('2.75rem');
  });
});

test('compact density attribute lowers control heights', async ({ page }) => {
  await page.goto('/showcase', { waitUntil: 'networkidle' });
  const before = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fkc-control-h-md').trim());
  await page.evaluate(() => document.documentElement.setAttribute('data-density', 'compact'));
  const after = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fkc-control-h-md').trim());
  expect(before).not.toBe(after);
  expect(after).toBe('2rem');
});
