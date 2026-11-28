/**
 * G3 evidence — axe WCAG 2.2 AA sweep over every built Storybook story.
 *
 * Usage: pnpm build-storybook && pnpm audit:stories
 * Serves storybook-static on an ephemeral loopback port, walks index.json and
 * runs axe inside each story iframe. Exits 1 if any violation is found.
 */
import { createServer } from 'node:http';
import { readFile, access } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = join(process.cwd(), 'storybook-static');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8'
};

try {
  await access(join(root, 'index.json'));
} catch {
  console.error('[stories] storybook-static/index.json not found — run `pnpm build-storybook` first.');
  process.exit(1);
}

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    const file = normalize(join(root, pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root)) {
      response.writeHead(403).end();
      return;
    }
    const data = await readFile(file);
    response.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    response.end(data);
  } catch {
    response.writeHead(404).end('not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const index = JSON.parse(await readFile(join(root, 'index.json'), 'utf8'));
const stories = Object.values(index.entries).filter((entry) => entry.type === 'story');

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const findings = [];

/** The preview addon may still hold the axe global; retry the same story. */
async function analyzeStory() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await new AxeBuilder({ page }).withTags(TAGS).analyze();
    } catch (error) {
      if (!String(error).includes('Axe is already running') || attempt === 3) throw error;
      await page.waitForTimeout(400 * attempt);
    }
  }
}

for (const story of stories) {
  const url = `${base}/iframe.html?id=${encodeURIComponent(story.id)}&viewMode=story`;
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(250);
  const results = await analyzeStory();
  if (results.violations.length > 0) {
    findings.push({
      id: story.id,
      title: story.title,
      violations: results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target)
      }))
    });
  }
}

await browser.close();
await new Promise((resolve) => server.close(resolve));

if (findings.length > 0) {
  console.error(JSON.stringify({ stories: stories.length, findings }, null, 2));
  process.exit(1);
}
console.log(`[stories] ${stories.length}/${stories.length} stories pass axe WCAG 2.2 AA.`);
