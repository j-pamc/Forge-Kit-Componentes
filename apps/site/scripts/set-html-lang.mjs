/**
 * P8 — after `next build`: the prerendered HTML of every localized route gets the right <html lang>.
 *
 * The site keeps ONE root layout so that switching language is a client-side navigation (no reload,
 * SPA by principle). A single root layout renders `lang="en"` into all static HTML, so first paint, crawlers and
 * screen readers saw the wrong language on /pt-AO. This step rewrites the attribute in the
 * generated files (the client script in layout.tsx keeps it right during SPA navigation).
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const appDir = path.join(root, '.next', 'server', 'app');
const LOCALES = ['pt-AO'];

if (!existsSync(appDir)) {
  console.error('[lang] .next/server/app not found — run next build first');
  process.exit(1);
}

let patched = 0;
let checked = 0;
(function walk(dir, relative) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (entry.name.startsWith('[')) continue; // route templates, not pages
      walk(full, rel);
      continue;
    }
    if (!entry.name.endsWith('.html')) continue;
    const first = rel.split('/')[0].replace(/[.]html$/, '');
    const locale = LOCALES.find((l) => l === first);
    if (!locale) continue;
    checked += 1;
    const html = readFileSync(full, 'utf8');
    const next = html.replace('<html lang="en"', `<html lang="${locale}"`);
    if (next !== html) {
      writeFileSync(full, next);
      patched += 1;
    }
  }
})(appDir, '');

if (checked === 0) {
  console.error('[lang] no localized HTML found — the route layout changed; update this script');
  process.exit(1);
}
console.log(`[lang] ${patched}/${checked} localized pages now carry their own <html lang>`);
