import { test, expect, type Page } from '@playwright/test';

/**
 * Audit regression guards: no page-level horizontal scroll at 320 and 360 px,
 * interactive targets of at least 24 px (WCAG 2.5.8) and field widths capped by
 * --fkc-field-max-w unless fullWidth is set. Axe does not cover any of these.
 */

const DEMO = 'http://localhost:3100';
const SITE = 'http://localhost:3200';

const pages = [
  `${DEMO}/showcase`,
  `${DEMO}/workspace/tasks`,
  `${DEMO}/login`,
  `${SITE}/`,
  `${SITE}/pt-AO`,
  `${SITE}/docs`,
  `${SITE}/docs/components/date-picker`
];

async function overflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
}

for (const width of [320, 360]) {
  for (const url of pages) {
    test(`no horizontal page scroll at ${width}px: ${url}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(url, { waitUntil: 'networkidle' });
      await expect.poll(() => overflow(page), { timeout: 3000 }).toBeLessThanOrEqual(0);
    });
  }
}

for (const url of [`${DEMO}/showcase`, `${DEMO}/workspace/tasks`, `${SITE}/docs/components/date-picker`]) {
  test(`interactive targets are at least 24px: ${url}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url, { waitUntil: 'networkidle' });
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, input:not([type=hidden]), [role=tab], [role=checkbox], [role=radio], nav a[href]')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && (r.width < 24 || r.height < 24);
        })
        .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`)
    );
    expect(small).toEqual([]);
  });
}

test('text-like fields are capped by --fkc-field-max-w at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${DEMO}/showcase`, { waitUntil: 'networkidle' });
  const widths = await page.evaluate(() => {
    const max = parseFloat(getComputedStyle(document.documentElement).fontSize) * 32;
    return [...document.querySelectorAll<HTMLElement>('.fkc-input, .fkc-textarea, .fkc-select, .fkc-combobox, .fkc-date-picker, .fkc-date-range-picker')]
      .filter((el) => !el.hasAttribute('data-fkc-full'))
      .map((el) => ({ w: el.getBoundingClientRect().width, max }))
      .filter((x) => x.w > x.max + 1);
  });
  expect(widths).toEqual([]);
});

test('a Select list opened inside a Dialog sits under its trigger and receives the pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${DEMO}/workspace/tasks`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'New task' }).click();
  const dialog = page.getByRole('dialog', { name: 'New task' });
  const trigger = dialog.getByRole('combobox', { name: 'Status' });
  await trigger.click();
  await expect(page.locator('.fkc-select__list')).toBeVisible();

  // The positioner settles after the list mounts; poll instead of measuring the first frame.
  await page.waitForTimeout(400);
  const geometry = await page.evaluate(() => {
    const trigger = document.querySelector('dialog[open] [role=combobox]')!.getBoundingClientRect();
    const list = document.querySelector('.fkc-select__list')!;
    const option = list.querySelector('[role=option]')!.getBoundingClientRect();
    const hit = document.elementFromPoint(option.left + option.width / 2, option.top + option.height / 2);
    return {
      gap: list.getBoundingClientRect().top - trigger.bottom,
      hitsOption: Boolean(hit?.closest('.fkc-select__option')),
      inViewport: option.bottom <= window.innerHeight
    };
  });
  expect(geometry.gap).toBeGreaterThanOrEqual(0);
  expect(geometry.gap).toBeLessThan(24);
  expect(geometry.hitsOption).toBe(true);
  expect(geometry.inViewport).toBe(true);
});
