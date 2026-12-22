/**
 * Gate for a documentation page module (apps/site/lib/docs-pages/<slug>.ts): shape, honesty
 * and enough prose. TASK-063 requires at least 150 words of body text per page.
 *   node scripts/check-docs-page.mjs <slug>...
 * Fails when the structure is wrong, the prose is short or the text cites a path that does not exist.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const slugs =
  process.argv.slice(2).length > 0
    ? process.argv.slice(2)
    : readdirSync(path.join(root, 'apps/site/lib/docs-pages'))
        .filter((file) => file.endsWith('.ts') && file !== 'index.ts' && !file.startsWith('pt'))
        .map((file) => file.replace(/\.ts$/, ''));
if (slugs.length === 0) {
  console.error('usage: node scripts/check-docs-page.mjs [slug]...');
  process.exit(2);
}

const words = (text) =>
  String(text ?? '')
    .split(/\s+/)
    .filter((token) => /[A-Za-z0-9]/.test(token)).length;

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

  let page;
  try {
    ({ page } = await import(pathToFileURL(file).href));
  } catch (error) {
    fail(slug, `cannot be imported: ${error.message}`);
    continue;
  }

  if (!page || page.slug !== slug) fail(slug, 'exported page has the wrong slug');
  const intro = typeof page?.intro === 'string' ? page.intro : '';
  if (intro.length < 60) fail(slug, 'intro must be at least 60 characters');
  const sections = Array.isArray(page?.sections) ? page.sections : [];
  if (sections.length < 3) fail(slug, 'needs at least 3 sections with an id');
  const ids = sections.map((section) => section.id).filter(Boolean);
  if (new Set(ids).size !== ids.length) fail(slug, 'section ids must be unique');
  if (sections.some((section) => !section.title)) fail(slug, 'every section needs a title');

  const prose = [
    intro,
    ...sections.flatMap((section) => [
      section.body,
      ...(Array.isArray(section.bullets) ? section.bullets : [])
    ])
  ];
  const count = words(prose.join(' '));
  if (count < 150) fail(slug, `has ${count} words of prose; TASK-063 requires at least 150`);

  // honesty: every repository path cited must exist
  const cited = new Set(
    text.match(/\b(?:packages|apps|spec|docs|scripts|e2e)\/[A-Za-z0-9_.\/\[\]()-]+[A-Za-z0-9_]/g) ?? []
  );
  for (const cite of cited) {
    const clean = cite.replace(/[.,;:]+$/, '');
    // Site routes begin with the same prefixes as repository folders; they are not files.
    const siteRoute = /^docs\/(?:components|icons|templates)\//.test(clean);
    if (!siteRoute && !existsSync(path.join(root, clean))) {
      fail(slug, `cites a path that does not exist: ${clean}`);
    }
  }
  // no placeholders or marketing absolutes
  for (const banned of ['TODO', 'lorem', 'Lorem', 'coming soon', 'blazing', 'seamless', 'best-in-class']) {
    if (text.includes(banned)) fail(slug, `contains "${banned}"`);
  }
  if (!failed) console.log(`[docs-page] ${slug}: ok (${count} words, ${ids.length} sections)`);
}

process.exit(failed ? 1 : 0);
