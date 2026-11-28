/**
 * Style lint (T1.3) — spec rules:
 *   logical CSS          → only logical CSS properties (RTL always on)
 *   tokens               → only tokens (no literal colors), no loose strings
 *   legal (D12)         → no external url() and no @import
 *
 * Run: node scripts/lint.mjs (exit 1 if there are problems)
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, '..', '..', '..');

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|hwb)\s*\(/i;
const EXTERNAL_URL = /url\(\s*['"]?https?:/i;
// left/right as a SEGMENT of the property (margin-left, border-left-color, border-top-left-radius)
const PHYSICAL_PROP = /(^|-)(left|right)(-|$)/;
// Common named colors (the system colors — ButtonText, Highlight... — are allowed)
const NAMED_COLORS = new Set(
  ('red blue green white black gray grey orange yellow purple pink brown cyan magenta ' +
    'lime navy teal silver maroon olive aqua fuchsia coral gold indigo violet crimson ' +
    'salmon khaki turquoise beige ivory linen snow wheat tan azure').split(' ')
);

/** @returns {string[]} problems found */
export function lintCss(css, { component = true } = {}) {
  const problems = [];
  const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');

  if (/@import/i.test(semComentarios)) problems.push('@import forbidden (zero external assets)');

  semComentarios.replace(/\{([^{}]*)\}/g, (_m, body) => {
    for (const decl of String(body).split(';')) {
      const d = decl.trim();
      if (!d) continue;
      const i = d.indexOf(':');
      if (i < 0) continue;
      const prop = d.slice(0, i).trim().toLowerCase();
      const value = d.slice(i + 1).trim();

      // Custom properties are how tokens are defined — exempt from the color rules, but a
      // component token may not hold a literal size (R3): it must reference a size/space token.
      if (prop.startsWith('--')) {
        if (component && prop.startsWith('--fkc-') && /(^|[\s(,])-?\d*\.?\d+(rem|em|px|ch|vw|vh)\b/.test(value.replace(/var\([^)]*\)/g, '')) && value !== '1px') {
          problems.push(`literal size "${value}" in "${prop}" — use var(--fkc-size-*) or var(--fkc-space-*)`);
        }
        continue;
      }

      if (prop === 'left' || prop === 'right' || PHYSICAL_PROP.test(prop)) {
        problems.push(`physical property "${prop}" — use the logical property (RTL)`);
      }
      if (prop === 'float' && /\b(left|right)\b/i.test(value)) {
        problems.push(`float with directional value "${value}" — forbidden in RTL`);
      }
      if ((prop === 'text-align' || prop === 'clear') && /\b(left|right)\b/i.test(value)) {
        problems.push(`${prop}: directional value "${value}" — use start/end`);
      }
      const nomeada = value
        .split(/[\s,()]+/)
        .find((w) => NAMED_COLORS.has(w.toLowerCase()));
      if (COLOR_LITERAL.test(value) || nomeada) {
        problems.push(`literal color${nomeada ? ` "${nomeada}"` : ''} in "${prop}" — use var(--fkc-*)`);
      }
      if (EXTERNAL_URL.test(value)) {
        problems.push(`external url() in "${prop}" — zero third-party assets`);
      }
    }
    return _m;
  });
  return problems;
}

/** Literal visible text in JSX — the messages come from texts (T3.5). */
export function lintTsx(code) {
  const problems = [];
  const semComentarios = code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const m of semComentarios.matchAll(/(?<=>)([^<>{}]*[A-Za-z]{2,}[^<>{}]*)(?=<)/g)) {
    // Not text: TS type annotation (`=> Type | Promise<…>`) — the > belongs to an arrow function.
    if (m.index !== undefined && m.index > 1 && semComentarios[m.index - 2] === '=') continue;
    const text = m[1];
    if (!text.trim()) continue;
    if (/[();=]/.test(text)) continue; // not JSX text (it's code between generics/expressions)
    problems.push(`visible text "${text.trim()}" in JSX — use texts (T3.5)`);
  }
  return problems;
}

function* walk(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

/** Scans packages/<pkg>/src (css, ts, tsx) and apps/<app>/app (css). */
export function lintRepo() {
  const found = [];
  const add = (file, msgs) => {
    for (const message of msgs) found.push({ file: path.relative(repo, file).replaceAll('\\', '/'), message });
  };

  for (const scope of ['packages', 'apps']) {
    const base = path.join(repo, scope);
    if (!existsSync(base)) continue;
    for (const pkg of readdirSync(base, { withFileTypes: true })) {
      if (!pkg.isDirectory()) continue;
      const srcDirs =
        scope === 'packages'
          ? [path.join(base, pkg.name, 'src')]
          : [path.join(base, pkg.name, 'app')];
      for (const dir of srcDirs) {
        for (const file of walk(dir)) {
          if (file.endsWith('.css')) add(file, lintCss(readFileSync(file, 'utf8'), { component: file.split(path.sep).join('/').includes('/components/') }));
          else if (scope === 'packages' && file.endsWith('.tsx')) {
            // Rule 4 targets component code. Stories are documentation fixtures rendered
            // only inside Storybook, so their demo copy is not user-facing runtime text.
            if (file.endsWith('.stories.tsx')) continue;
            add(file, lintTsx(readFileSync(file, 'utf8')));
          }
        }
      }
    }
  }
  return found;
}

function main() {
  const found = lintRepo();
  if (found.length > 0) {
    console.error('[lint] FAILED:');
    for (const p of found) console.error(`  - ${p.file}: ${p.message}`);
    process.exit(1);
  }
  console.log('[lint] OK — logical properties, tokens and no external assets.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
