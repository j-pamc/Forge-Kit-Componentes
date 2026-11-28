import { test, expect } from '@playwright/test';

/** A9: no console errors, hydration mismatches or failed requests on key pages (production build). */
const PAGES = [
  ['demo', '/'],
  ['demo', '/showcase'],
  ['demo', '/workspace/tasks'],
  ['demo', '/login'],
  ['demo', '/stress'],
  ['site', 'http://localhost:3200/'],
  ['site', 'http://localhost:3200/docs'],
  ['site', 'http://localhost:3200/docs/components/select'],
  ['site', 'http://localhost:3200/pt-AO/docs'],
  ['site', 'http://localhost:3200/pt-AO']
] as const;

for (const [app, url] of PAGES) {
  test(`${app} ${url}: no console errors or failed requests`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') problems.push(`${message.type()}: ${message.text()}`);
    });
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
    page.on('response', (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    expect(problems).toEqual([]);
  });
}
