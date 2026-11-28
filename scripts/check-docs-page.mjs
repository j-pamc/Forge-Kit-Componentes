/**
 * Gate for a documentation page module (apps/site/lib/docs-pages/<slug>.ts): shape and honesty.
 *   node scripts/check-docs-page.mjs <slug>...
 * Fails when the structure is wrong or when the text cites a repository path that does not exist.
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const slugs = process.argv.slice(2);
if (slugs.length === 0) {
  console.error('usage: node scripts/check-docs-page.mjs <slug>...');
  process.exit(2);
}

let failed = false;
const fail = (slug, message) => {
  failed = true;
  console.error(`[docs-page] ${slug}: ${message}`);
};

for (const slug of slugs) {
  const file = path.join(root, 'apps/site/lib/docs-pages', `${slug}.ts`);
  if (!existsSync(file)) {
    fail(slug, 'file not found');
    continue;
  }
  const text = readFileSync(file, 'utf8');
  if (!/export const page: DocsPageDef = \{/.test(text)) fail(slug, 'must export `const page: DocsPageDef`');
  if (!text.includes(`slug: '${slug}'`)) fail(slug, `must contain slug: '${slug}'`);
  const intro = /intro:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`]*)`)/.exec(text);
  const introText = intro ? (intro[1] ?? intro[2] ?? intro[3] ?? '') : '';
  if (introText.length < 60) fail(slug, 'intro must be at least 60 characters');
  const ids = [...text.matchAll(/\bid:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
  if (ids.length < 3) fail(slug, 'needs at least 3 sections with an id');
  if (new Set(ids).size !== ids.length) fail(slug, 'section ids must be unique');
  const titles = (text.match(/\btitle:\s*['"`]/g) ?? []).length;
  if (titles < ids.length + 1) fail(slug, 'every section needs a title');
  // honesty: every repository path cited must exist
  const cited = new Set(text.match(/\b(?:packages|apps|spec|docs|scripts|e2e)\/[A-Za-z0-9_.\/\[\]()-]+[A-Za-z0-9_]/g) ?? []);
  for (const cite of cited) {
    const clean = cite.replace(/[.,;:]+$/, '');
    if (!existsSync(path.join(root, clean))) fail(slug, `cites a path that does not exist: ${clean}`);
  }
  // no placeholders or marketing absolutes
  for (const banned of ['TODO', 'lorem', 'Lorem', 'coming soon', 'blazing', 'seamless', 'best-in-class']) {
    if (text.includes(banned)) fail(slug, `contains "${banned}"`);
  }
  if (!failed) console.log(`[docs-page] ${slug}: ok (${ids.length} sections, ${cited.size} cited paths)`);
}

process.exit(failed ? 1 : 0);
