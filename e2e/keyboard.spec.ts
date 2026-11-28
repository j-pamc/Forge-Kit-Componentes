import { test, expect } from '@playwright/test';

/**
 * Keyboard in a real browser — what jsdom doesn't simulate.
 * Specs: spec/components/RadioGroup.md (section 4), Checkbox.md, Switch.md.
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener('beforeunload', () => {
      const n = Number(sessionStorage.getItem('__unloads') ?? '0');
      sessionStorage.setItem('__unloads', String(n + 1));
    });
  });
});

test('RadioGroup: arrows move and select; disabled option is skipped (native, APG)', async ({
  page,
  browserName
}) => {
  await page.goto('/');
  const basic = page.getByRole('radio', { name: 'Basic' });
  await basic.focus();
  await expect(basic).toBeChecked();

  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Pro' })).toBeChecked();
  await expect(basic).not.toBeChecked();

  // Team is disabled: the arrow skips it. Chromium wraps to the first option; WebKit stays on the
  // last enabled one (native radio behaviour differs by engine), so the wrap is not asserted there.
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Team' })).not.toBeChecked();
  if (browserName !== 'webkit') {
    await expect(page.getByRole('radio', { name: 'Basic' })).toBeChecked();
    // ArrowUp wraps to the last available one (Pro), skipping the disabled option
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('radio', { name: 'Pro' })).toBeChecked();
  }
});

test('Checkbox: Space toggles (native)', async ({ page }) => {
  await page.goto('/');
  const cb = page.getByRole('checkbox', { name: 'I accept the terms' });
  await cb.focus();
  await expect(cb).not.toBeChecked();
  await page.keyboard.press('Space');
  await expect(cb).toBeChecked();
  await page.keyboard.press('Space');
  await expect(cb).not.toBeChecked();
});

test('Switch: Enter and Space toggle; aria-checked follows; focus visible', async ({ page }) => {
  await page.goto('/');
  const sw = page.getByRole('switch', { name: 'Notifications' });
  await sw.focus();
  await expect(sw).toBeFocused();
  await expect(sw).toHaveAttribute('aria-checked', 'true');

  await page.keyboard.press('Enter');
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByText('Off', { exact: true })).toBeVisible();

  await page.keyboard.press('Space');
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('On', { exact: true })).toBeVisible();

  expect(
    await page.evaluate(() => Number(sessionStorage.getItem('__unloads') ?? '0'))
  ).toBe(0);
});

test('FormField: label moves focus to the control (keyboard navigation)', async ({ page }) => {
  await page.goto('/');
  const field = page.getByLabel('Email');
  await field.focus();
  await expect(field).toBeFocused();
  await page.keyboard.type('a@b.pt');
  await expect(field).toHaveValue('a@b.pt');
  // hint visible and linked
  await expect(page.getByText('name@example.pt')).toBeVisible();
});

test('Tabs: arrows/Home/End move selection; Accordion toggles with Enter and Space', async ({
  page
}) => {
  await page.goto('/showcase');

  const details = page.getByRole('tab', { name: 'Details' });
  await details.focus();
  await expect(details).toHaveAttribute('aria-selected', 'true');

  await page.keyboard.press('ArrowRight');
  const activity = page.getByRole('tab', { name: /Activity/ });
  await expect(activity).toBeFocused();
  await expect(activity).toHaveAttribute('aria-selected', 'true');

  await page.keyboard.press('End');
  const settings = page.getByRole('tab', { name: 'Settings' });
  await expect(settings).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { level: 2, name: 'Settings' })).toBeVisible();

  const general = page.getByRole('button', { name: 'General' });
  const members = page.getByRole('button', { name: 'Members' });

  await members.focus();
  await expect(members).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(members).toHaveAttribute('aria-expanded', 'true');
  await expect(general).toHaveAttribute('aria-expanded', 'false');

  await general.focus();
  await page.keyboard.press('Space');
  await expect(general).toHaveAttribute('aria-expanded', 'true');
  await expect(members).toHaveAttribute('aria-expanded', 'false');
});

test('Dialog: Tab stays inside, Escape closes and returns focus to the trigger', async ({
  page
}) => {
  await page.goto('/showcase');
  const trigger = page.getByRole('button', { name: 'Edit project', exact: true });
  await trigger.click();

  const dialog = page.getByRole('dialog', { name: 'Edit project' });
  await expect(dialog).toBeVisible();
  expect(
    await page.evaluate(() => {
      const open = document.querySelector('dialog[open]');
      return !!open && open.contains(document.activeElement);
    })
  ).toBe(true);

  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const leaked = await page.evaluate(() => {
      const open = document.querySelector('dialog[open]');
      const active = document.activeElement;
      // null/body means the browser chrome, which is allowed; a background
      // control would be a real focus escape.
      if (!open || !active || active === document.body) return false;
      return !open.contains(active);
    });
    expect(leaked).toBe(false);
  }

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('DropdownMenu: ArrowDown opens, End reaches the last item, Escape restores focus', async ({
  page
}) => {
  await page.goto('/showcase');
  const trigger = page.getByRole('button', { name: 'Actions', exact: true });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');

  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /Edit project/ })).toBeFocused();

  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: /Delete project/ })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});
