import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'http://localhost:3200';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'apps/site/lib/docs-pages');
const slugs = readdirSync(dir)
  // pt*.ts hold the Portuguese bodies served under /pt, not pages of their own
  .filter((file) => file.endsWith('.ts') && file !== 'index.ts' && !/^pt(-|[.])/.test(file))
  .map((file) => file.replace(/[.]ts$/, ''))
  .filter((slug) => /id: '/.test(readFileSync(path.join(dir, `${slug}.ts`), 'utf8')));

/** Every written documentation page is published, readable at 360px and passes axe. */
for (const slug of slugs) {
  test(`docs page ${slug}: renders, no overflow at 360px, axe clean`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${SITE}/docs/${slug}`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.locator('main h2').count()).toBeGreaterThanOrEqual(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    // WCAG 1.4.3 exempts inactive components, like the sample of the disabled text colour.
    const results = await new AxeBuilder({ page }).exclude('[data-fkc-color="disabled"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} ${v.nodes[0]?.target.join(" ")} ${v.nodes[0]?.html.slice(0, 160)}`)).toEqual([]);
  });
}
