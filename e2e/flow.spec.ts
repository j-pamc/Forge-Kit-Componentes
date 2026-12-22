import { test, expect } from '@playwright/test';

/**
 * Flow editor: a real pointer click must select the node and fill the inspector.
 * Pointer capture on pointerdown used to retarget the click to the SVG, so the node
 * never received it (TASK-069 / visual audit).
 */
test('Flow editor: clicking a node fills the inspector', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'the editor interaction is engine-neutral; run once');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('http://localhost:3200/docs/components/flow', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Editor' }).click();
  await page.waitForTimeout(800);
  const editor = page.locator('#editor');
  const label = editor.locator('.fkc-flow-editor__inspector input').first();
  const start = editor.locator('.fkc-diagram__node[data-fkc-node="start"]');
  const startBox = await start.boundingBox();
  expect(startBox).not.toBeNull();
  if (startBox) await page.mouse.click(startBox.x + startBox.width / 2, startBox.y + startBox.height / 2);
  await expect(label).toHaveValue('Receipt received');

  const check = editor.locator('.fkc-diagram__node[data-fkc-node="check"]');
  const box = await check.boundingBox();
  expect(box).not.toBeNull();
  if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(label).toHaveValue('Check the receipt');
  await expect(check).toHaveAttribute('data-fkc-selected', '');
  await label.fill('Review invoice');
  await expect(check).toContainText('Review invoice');

  await page.getByRole('button', { name: 'Add step' }).click();
  await expect(label).toHaveValue('step');

  const edgesBefore = await editor.locator('.fkc-diagram__edge').count();
  await editor.getByRole('combobox', { name: 'Connect to' }).selectOption('end');
  await editor.getByRole('button', { name: 'Add connection' }).click();
  await expect(editor.locator('.fkc-diagram__edge')).toHaveCount(edgesBefore + 1);
  await expect(editor.getByRole('combobox', { name: 'Connect to' })).toHaveValue('');

  await editor.locator('.fkc-diagram__svg').click({ position: { x: 20, y: 240 } });
  await expect(editor.locator('.fkc-flow-editor__inspector input')).toHaveCount(0);
});
