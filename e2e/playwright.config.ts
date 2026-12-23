import { defineConfig } from '@playwright/test';

/**
 * T1.9 — shared E2E harness.
 * Runs against the Next demo (build + start); the same class/attribute contract
 * will allow reusing these specs in the Angular and Blazor demos (G7/G8).
 */
export default defineConfig({
  testDir: '.',
  timeout: 30_000,
  fullyParallel: true,
  // Chromium on Windows stalls the overlay axe run with the default CPU count.
  workers: 2,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:3100'
  },
  // TASK-066: one baseline folder per browser project and system (chromium-win32, chromium-linux): each
  // system draws text with other fonts and smoothing, so one set cannot serve both. CI compares the Linux set.
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}-{platform}/{testFilePath}/{arg}{ext}',
  webServer: [
    {
      command: 'pnpm --filter @forgekc/demo-next start',
      url: 'http://localhost:3100',
      env: { ...process.env, PORT: '3100' },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000
    },
    {
      // T1.12 skeleton — the locale switcher and axe-per-language live here.
      command: 'pnpm --filter @forgekc/site start',
      url: 'http://localhost:3200',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000
    }
  ],
  // Audit A8: the same suite runs on Chromium and WebKit. Firefox is opt-in (FKC_FIREFOX=1): the Playwright
  // Firefox build is blocked by some Windows security setups. FKC_FIREFOX_PATH points at another executable.
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    ...(process.env.FKC_FIREFOX || process.env.CI
      ? [
          {
            name: 'firefox',
            // Playwright's Firefox sometimes crashes inside an axe run ("Page crashed"). One more try in CI; a test
            // that needs it is listed as flaky, and a real failure still fails twice.
            retries: process.env.CI ? 1 : 0,
            use: {
              browserName: 'firefox' as const,
              launchOptions: process.env.FKC_FIREFOX_PATH ? { executablePath: process.env.FKC_FIREFOX_PATH } : {}
            }
          }
        ]
      : [])
  ]});
