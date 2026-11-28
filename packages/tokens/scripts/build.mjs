/**
 * Token generator for @forgekc/tokens (T2.1, T2.2)
 *
 * Source of truth: src/tokens.json (DTCG).
 * Outputs: dist/tokens.css (CSS vars in @layer fkc.tokens),
 *          dist/index.js + dist/index.d.ts (resolved TS constants).
 *
 * Rules:
 *  - Primitives  -> --fkc-p-<group>-<step>
 *  - Semantics    -> --fkc-color-<name>, always via var(--fkc-p-...) in CSS
 *  - Dark mode    -> :root[data-mode="dark"] + mirror @media (prefers-color-scheme: dark)
 *  - Deterministic: same input => same output (byte for byte)
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const REF = /^\{([^}]+)\}$/;

/** DTCG leaves under `prefix` (e.g. ['semantic','light']); full path preserved; $type inherited from the ancestor. */
export function flatten(node, prefix = []) {
  const out = [];
  const matches = (p) => prefix.every((seg, i) => p[i] === seg);
  const walk = (cur, curPath, inheritedType) => {
    if (cur && typeof cur === 'object' && '$value' in cur) {
      if (matches(curPath)) {
        out.push({ path: curPath, value: cur.$value, type: cur.$type ?? inheritedType });
      }
      return;
    }
    if (cur && typeof cur === 'object') {
      const type = typeof cur.$type === 'string' ? cur.$type : inheritedType;
      for (const [key, child] of Object.entries(cur)) {
        if (key.startsWith('$')) continue;
        walk(child, [...curPath, key], type);
      }
    }
  };
  walk(node, [], undefined);
  return out;
}

/** Resolves "{a.b.c}" recursively; literal values pass through unchanged. */
export function resolveToken(doc, tokenPath) {
  let cur = doc;
  for (const seg of tokenPath) {
    if (!cur || typeof cur !== 'object') {
      cur = undefined;
      break;
    }
    cur = cur[seg];
  }
  if (cur === undefined && tokenPath[0] === 'semantic' && tokenPath[1] !== 'light') {
    return resolveToken(doc, ['semantic', 'light', ...tokenPath.slice(2)]);
  }
  if (!cur || typeof cur !== 'object' || !('$value' in cur)) {
    throw new Error(`Token not found: ${tokenPath.join('.')}`);
  }
  const v = cur.$value;
  const m = typeof v === 'string' ? REF.exec(v) : null;
  if (!m) return v;
  return resolveToken(doc, m[1].split('.'));
}

/** Reference in CSS: "{color.brand.600}" -> var(--fkc-p-brand-600) */
function cssValue(doc, raw) {
  const m = typeof raw === 'string' ? REF.exec(raw) : null;
  if (m) return `var(--fkc-p-${m[1].split('.').slice(1).join('-')})`;
  return String(raw);
}

function semName(tokenPath) {
  // ['semantic', <mode>, <group>, ...name] -> --fkc-<group>-<name>
  return `--fkc-${tokenPath.slice(2).join('-')}`;
}

/** Conditional adjustments: density, coarse pointer, reduced motion. */
const ADJUSTMENTS = [
  '  :root[data-density="compact"] {',
  '    --fkc-control-h-sm: 1.5rem;',
  '    --fkc-control-h-md: 2rem;',
  '    --fkc-control-h-lg: 2.5rem;',
  '  }',
  '  @media (pointer: coarse) {',
  '    :root { --fkc-hit-min: 2.75rem; }',
  '  }',
  '  @media (prefers-reduced-motion: reduce) {',
  '    :root { --fkc-duration-fast: 1ms; --fkc-duration-normal: 1ms; --fkc-duration-slow: 1ms; }',
  '  }'
];

export function generateCss(doc) {
  const lines = [];
  lines.push('/* ForgeKC tokens — GENERATED from src/tokens.json; do not edit by hand. */');
  lines.push('@layer fkc.tokens {');
  // Tier 1 (primitive colors) + static Tier 2 — mode-independent
  lines.push('  :root {');
  for (const t of flatten(doc).filter((t) => t.path[0] === 'color')) {
    lines.push(`    --fkc-p-${t.path.slice(1).join('-')}: ${t.value};`);
  }
  for (const t of flatten(doc).filter((t) => t.path[0] !== 'color' && t.path[0] !== 'semantic')) {
    lines.push(`    --fkc-${t.path.join('-')}: ${t.value};`);
  }
  lines.push('  }');
  // Outside the :root block: nested inside it these would become `:root :root[...]` and never match.
  lines.push(...ADJUSTMENTS);
  // Semantic Tier 2 — light mode
  lines.push('  :root, :root[data-mode="light"] {');
  lines.push('    color-scheme: light;');
  for (const t of flatten(doc, ['semantic', 'light'])) {
    lines.push(`    ${semName(t.path)}: ${cssValue(doc, t.value)};`);
  }
  lines.push('  }');
  lines.push('  :root[data-mode="dark"], [data-mode="dark"] {');
  lines.push('    color-scheme: dark;');
  for (const t of flatten(doc, ['semantic', 'dark'])) {
    if (t.path[0] !== 'semantic' || t.path[1] !== 'dark') continue;
    lines.push(`    ${semName(t.path)}: ${cssValue(doc, t.value)};`);
  }
  lines.push('  }');
  lines.push('  @media (prefers-color-scheme: dark) {');
  lines.push('    :root:not([data-mode]) {');
  for (const t of flatten(doc, ['semantic', 'dark'])) {
    if (t.path[0] !== 'semantic' || t.path[1] !== 'dark') continue;
    lines.push(`      ${semName(t.path)}: ${cssValue(doc, t.value)};`);
  }
  lines.push('    }');
  lines.push('  }');
  // High contrast (T2.5/T2.6): explicit attribute, the theme alias,
  // then the prefers-contrast fallback. Wrapper selectors keep the Storybook
  // theme demos honest (any element can opt in).
  lines.push(
    '  :root[data-contrast="high"], [data-contrast="high"], :root[data-theme="high-contrast"], [data-theme="high-contrast"] {'
  );
  lines.push('    color-scheme: light;');
  for (const t of flatten(doc, ['semantic', 'highContrastLight'])) {
    lines.push(`    ${semName(t.path)}: ${cssValue(doc, t.value)};`);
  }
  lines.push('  }');
  lines.push(
    '  :root[data-contrast="high"][data-mode="dark"], [data-contrast="high"][data-mode="dark"], :root[data-theme="high-contrast"][data-mode="dark"], [data-theme="high-contrast"][data-mode="dark"] {'
  );
  lines.push('    color-scheme: dark;');
  for (const t of flatten(doc, ['semantic', 'highContrastDark'])) {
    lines.push(`    ${semName(t.path)}: ${cssValue(doc, t.value)};`);
  }
  lines.push('  }');
  lines.push('  @media (prefers-contrast: more) {');
  lines.push('    :root:not([data-contrast]) {');
  for (const t of flatten(doc, ['semantic', 'highContrastLight'])) {
    lines.push(`      ${semName(t.path)}: ${cssValue(doc, t.value)};`);
  }
  lines.push('    }');
  lines.push('    :root:not([data-contrast])[data-mode="dark"] {');
  for (const t of flatten(doc, ['semantic', 'highContrastDark'])) {
    lines.push(`      ${semName(t.path)}: ${cssValue(doc, t.value)};`);
  }
  lines.push('    }');
  lines.push('  }');
  lines.push('  @media (prefers-contrast: more) and (prefers-color-scheme: dark) {');
  lines.push('    :root:not([data-contrast]):not([data-mode]) {');
  for (const t of flatten(doc, ['semantic', 'highContrastDark'])) {
    lines.push(`      ${semName(t.path)}: ${cssValue(doc, t.value)};`);
  }
  lines.push('    }');
  lines.push('  }');
  lines.push('}');
  return lines.join('\n') + '\n';
}

const isIdent = (k) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k);

function objToTs(obj, indent = '  ') {
  const entries = Object.entries(obj).map(
    ([k, v]) => `${indent}${isIdent(k) ? k : JSON.stringify(k)}: ${JSON.stringify(v)},`
  );
  return `{\n${entries.join('\n')}\n}`;
}

/** Every semantic colour token as a CSS custom property name, sorted, for the `ColorToken` type. */
export function colorTokenNames(doc) {
  const names = new Set();
  for (const mode of ['light', 'dark', 'highContrastLight', 'highContrastDark']) {
    for (const t of flatten(doc, ['semantic', mode])) {
      if (t.path[2] === 'color') names.add(`--fkc-color-${t.path.slice(3).join('-')}`);
    }
  }
  return [...names].sort();
}

const colorTokenType = (doc) =>
  ['export type ColorToken =', ...colorTokenNames(doc).map((n) => `  | ${JSON.stringify(n)}`)].join('\n') + ';';

export function generateTs(doc) {
  const flatMode = (mode) => {
    const base =
      mode === 'light'
        ? {}
        : mode === 'dark' || mode === 'highContrastLight'
          ? flatMode('light')
          : flatMode('dark');
    const merged = { ...base };
    for (const t of flatten(doc, ['semantic', mode])) {
      const key = (t.path[2] === 'color' ? t.path.slice(3) : t.path.slice(2)).join('-');
      merged[key] = resolveToken(doc, t.path);
    }
    return merged;
  };
  const staticsMap = {};
  for (const t of flatten(doc)) {
    if (t.path[0] === 'color' || t.path[0] === 'semantic') continue;
    staticsMap[t.path.join('-')] = t.value;
  }
  const light = flatMode('light');
  const dark = flatMode('dark');
  const highContrastLight = flatMode('highContrastLight');
  const highContrastDark = flatMode('highContrastDark');
  return [
    '/* ForgeKC tokens — GENERATED from src/tokens.json; do not edit by hand. */',
    `export const statics = ${objToTs(staticsMap)} as const;`,
    `export const light = ${objToTs(light)} as const;`,
    `export const dark = ${objToTs(dark)} as const;`,
    `export const highContrastLight = ${objToTs(highContrastLight)} as const;`,
    `export const highContrastDark = ${objToTs(highContrastDark)} as const;`,
    'export const tokens = { light, dark, highContrastLight, highContrastDark, statics } as const;',
    'export type Mode = "light" | "dark" | "highContrastLight" | "highContrastDark";',
    'export type TokenName = keyof typeof light;',
    colorTokenType(doc),
    'export default tokens;',
    ''
  ].join('\n');
}

function generateDts(doc) {
  return [
    '/* ForgeKC tokens — GENERATED; do not edit by hand. */',
    'export declare const statics: Readonly<Record<string, string>>;',
    'export declare const light: Readonly<Record<string, string>>;',
    'export declare const dark: Readonly<Record<string, string>>;',
    'export declare const highContrastLight: Readonly<Record<string, string>>;',
    'export declare const highContrastDark: Readonly<Record<string, string>>;',
    'export declare const tokens: { readonly light: typeof light; readonly dark: typeof dark; readonly highContrastLight: typeof highContrastLight; readonly highContrastDark: typeof highContrastDark; readonly statics: typeof statics };',
    'export type Mode = "light" | "dark" | "highContrastLight" | "highContrastDark";',
    'export type TokenName = string;',
    colorTokenType(doc),
    'export default tokens;',
    ''
  ].join('\n');
}

/** WCAG 2.x contrast between two hex values (#RGB or #RRGGBB). */
export function contrast(a, b) {
  const lum = (hex) => {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
    const ch = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
    const lin = ch.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

function main() {
  const src = path.join(here, '..', 'src', 'tokens.json');
  const dist = path.join(here, '..', 'dist');
  const doc = JSON.parse(readFileSync(src, 'utf8'));
  mkdirSync(dist, { recursive: true });
  writeFileSync(path.join(dist, 'tokens.css'), generateCss(doc));
  writeFileSync(path.join(dist, 'index.js'), generateTs(doc));
  writeFileSync(path.join(dist, 'index.d.ts'), generateDts(doc));
  console.log('[tokens] dist/tokens.css, dist/index.js, dist/index.d.ts generated.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
