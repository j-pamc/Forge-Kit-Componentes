#!/usr/bin/env node
/**
 * forgekc-contrast — build-time contrast check for `color` + `background` props.
 *
 * Scans JSX/TSX files for elements that set BOTH a literal `color` and a literal
 * `background` (token name, `var(--token)`, hex or rgb), resolves token names
 * with the ForgeKC values for light, dark and the high-contrast modes, and warns
 * when the WCAG ratio is below 4.5:1.
 *
 *   npx forgekc-contrast [folders...] [--strict]
 *
 * Exit code 0 unless `--strict` is given and a warning was printed.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveToken } from './build.mjs';
import { contrastRatio } from './theme.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const MIN = 4.5;
const MODES = [
  ['light', 'light'],
  ['dark', 'dark'],
  ['high contrast light', 'highContrastLight'],
  ['high contrast dark', 'highContrastDark']
];
const EXT = /\.(tsx|jsx|mdx)$/;
const SKIP = new Set(['node_modules', 'dist', '.next', '.turbo', 'coverage', '.git']);

const doc = JSON.parse(readFileSync(path.join(here, '..', 'src', 'tokens.json'), 'utf8'));

function* walk(target) {
  const info = statSync(target);
  if (info.isFile()) {
    if (EXT.test(target)) yield target;
    return;
  }
  for (const name of readdirSync(target)) {
    if (!SKIP.has(name)) yield* walk(path.join(target, name));
  }
}

/** Opening tags with their attribute text: braces, quotes and `=>` never end a tag early. */
export function* openingTags(source) {
  const start = /<([A-Z][\w.]*)(?=[\s/>])/g;
  let match;
  while ((match = start.exec(source))) {
    let i = start.lastIndex;
    let depth = 0;
    let quote = '';
    for (; i < source.length; i += 1) {
      const ch = source[i];
      if (quote) {
        if (ch === '\\') i += 1;
        else if (ch === quote) quote = '';
      } else if (ch === '"' || ch === "'" || (ch === '`' && depth > 0)) quote = ch;
      else if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      else if (ch === '>' && depth === 0 && source[i - 1] !== '=') break;
    }
    yield { name: match[1], attrs: source.slice(start.lastIndex, i), index: match.index };
    start.lastIndex = Math.max(start.lastIndex, match.index + 1);
  }
}

/** The literal value of a prop (`prop="x"`, `prop={'x'}`, `prop={`x`}`), or undefined when it is dynamic. */
export function literalProp(attrs, prop) {
  const re = new RegExp(`(?:^|\\s)${prop}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{\\s*(?:"([^"]*)"|'([^']*)'|\`([^\`$]*)\`)\\s*\\})`);
  const m = re.exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5]) : undefined;
}

function hexOf(value, modeKey) {
  let text = value.trim();
  const variable = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(text);
  if (variable) text = variable[1];
  if (text.startsWith('--')) {
    const m = /^--fkc-color-([\w-]+)$/.exec(text);
    if (!m) return undefined;
    try {
      return resolveToken(doc, ['semantic', modeKey, 'color', m[1]]);
    } catch {
      return undefined;
    }
  }
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(text)) return text;
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(text);
  if (rgb) return '#' + [rgb[1], rgb[2], rgb[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('');
  return undefined;
}

const lineOf = (source, index) => source.slice(0, index).split('\n').length;

export function checkSource(source, file = 'input') {
  const warnings = [];
  for (const tag of openingTags(source)) {
    const color = literalProp(tag.attrs, 'color');
    const background = literalProp(tag.attrs, 'background');
    if (color === undefined || background === undefined) continue;
    const usesToken = [color, background].some((v) => v.includes('--'));
    for (const [label, key] of usesToken ? MODES : [['every mode', 'light']]) {
      const fg = hexOf(color, key);
      const bg = hexOf(background, key);
      if (!fg || !bg) continue;
      const ratio = contrastRatio(fg, bg);
      if (ratio < MIN) {
        warnings.push(
          `${file}:${lineOf(source, tag.index)}: color ${color} on background ${background} is ${ratio.toFixed(1)}:1 in ${label} (needs ${MIN}:1)`
        );
      }
    }
  }
  return warnings;
}

function main() {
  const args = process.argv.slice(2);
  const strict = args.includes('--strict');
  const folders = args.filter((a) => !a.startsWith('--'));
  const roots = folders.length > 0 ? folders : ['src'];
  const warnings = [];
  for (const root of roots) {
    for (const file of walk(root)) {
      warnings.push(...checkSource(readFileSync(file, 'utf8'), path.relative(process.cwd(), file) || file));
    }
  }
  for (const line of warnings) console.warn(line);
  console.log(`[forgekc-contrast] ${warnings.length} warning${warnings.length === 1 ? '' : 's'} in ${roots.join(', ')}`);
  process.exit(strict && warnings.length > 0 ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
