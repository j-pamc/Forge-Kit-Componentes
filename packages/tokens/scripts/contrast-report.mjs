/**
 * Contrast report — T2.8
 *
 * Renders dist/contrast-report.html from the canonical pairs (scripts/pairs.mjs):
 * every foreground/background pair in light and dark mode, its WCAG 2.x ratio
 * and the AA verdict, plus a demonstration of the OKLCH theme generator.
 *
 * Deterministic: same tokens.json => same HTML, byte for byte.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveToken } from './build.mjs';
import { contrastRatio, generateScale } from './theme.mjs';
import { CONTRAST_PAIRS } from './pairs.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** One row per canonical pair, with the resolved colours and the verdict. */
export function buildReportRows(doc) {
  return CONTRAST_PAIRS.map(([mode, fg, bg, min]) => {
    const foreground = resolveToken(doc, ['semantic', mode, 'color', fg]);
    const background = resolveToken(doc, ['semantic', mode, 'color', bg]);
    const ratio = contrastRatio(foreground, background);
    return {
      mode,
      fg,
      bg,
      foreground,
      background,
      min,
      ratio,
      pass: ratio >= min,
      aaa: ratio >= 7
    };
  });
}

function swatch(hex) {
  return `<span class="swatch" style="background:${escapeHtml(hex)}" title="${escapeHtml(hex)}"></span>`;
}

/** Renders the complete report as a standalone HTML document. */
export function renderContrastReport(doc) {
  const rows = buildReportRows(doc);
  const failures = rows.filter((row) => !row.pass);
  const seed = doc.color?.brand?.['600']?.$value ?? '#2563eb';
  const scale = generateScale(seed);

  const table = (mode) => {
    const modeRows = rows.filter((row) => row.mode === mode);
    return `
      <h2 id="${mode}">${mode} mode <span class="count">${modeRows.filter((r) => r.pass).length}/${modeRows.length} pass</span></h2>
      <table>
        <thead>
          <tr><th>Foreground</th><th></th><th>Background</th><th></th><th>Ratio</th><th>Minimum</th><th>Verdict</th></tr>
        </thead>
        <tbody>
          ${modeRows
            .map(
              (row) => `
            <tr class="${row.pass ? 'pass' : 'fail'}">
              <td><code>--fkc-color-${escapeHtml(row.fg)}</code> ${swatch(row.foreground)}</td>
              <td>${escapeHtml(row.foreground)}</td>
              <td><code>--fkc-color-${escapeHtml(row.bg)}</code> ${swatch(row.background)}</td>
              <td>${escapeHtml(row.background)}</td>
              <td class="ratio">${row.ratio.toFixed(2)}:1</td>
              <td>${row.min}:1</td>
              <td>${row.pass ? 'AA' : 'FAIL'}${row.pass && row.aaa ? ' (AAA)' : ''}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  };

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ForgeKC — contrast report (T2.8)</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 15px/1.5 system-ui, sans-serif; margin: 2rem auto; max-width: 60rem; padding: 0 1rem; }
  h1 { margin: 0 0 .25rem; }
  h2 { margin: 2rem 0 .5rem; display: flex; gap: .75rem; align-items: baseline; }
  .summary { padding: .75rem 1rem; border-radius: .5rem; font-weight: 600; }
  .ok { background: #d9f7e3; color: #0b5c2b; }
  .bad { background: #ffe1e1; color: #7a1212; }
  .count { font-size: .85rem; font-weight: 400; opacity: .75; }
  table { border-collapse: collapse; width: 100%; font-size: .9rem; }
  th, td { text-align: left; padding: .4rem .5rem; border-bottom: 1px solid rgba(127,127,127,.35); }
  td.ratio { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .swatch { display: inline-block; inline-size: 1.1rem; block-size: 1.1rem; border-radius: .25rem; border: 1px solid rgba(127,127,127,.5); vertical-align: middle; }
  tr.fail td { font-weight: 700; }
  .scale { display: flex; flex-wrap: wrap; gap: .5rem; margin: 1rem 0; }
  .scale figure { margin: 0; text-align: center; font-size: .7rem; }
  .scale .chip { display: block; inline-size: 3.5rem; block-size: 2.25rem; border-radius: .375rem; border: 1px solid rgba(127,127,127,.45); }
  code { font-size: .85em; }
</style>
</head>
<body>
  <h1>ForgeKC — contrast report</h1>
  <p>Generated from <code>spec/tokens.json</code> by <code>packages/tokens/scripts/contrast-report.mjs</code>.
     WCAG 2.2: text pairs need 4.5:1 (AA), boundaries and focus rings need 3:1.
     This file is generated during <code>pnpm build</code>.</p>
  <p class="summary ${failures.length === 0 ? 'ok' : 'bad'}">
    ${rows.length - failures.length}/${rows.length} pairs pass${
      failures.length > 0 ? ` — ${failures.length} failing` : ''
    }
  </p>
  ${table('light')}
  ${table('dark')}
  <h2 id="generator">Theme generator (OKLCH)</h2>
  <p>A 50–950 scale generated from <code>color.brand.600</code> (<code>${escapeHtml(seed)}</code>) — the seed's hue with the
     chroma tapering towards the extremes and a fixed perceptual lightness ladder.</p>
  <div class="scale">
    ${Object.entries(scale)
      .map(
        ([step, hex]) => `<figure><span class="chip" style="background:${escapeHtml(hex)}"></span>
          <figcaption>${escapeHtml(step)}<br><code>${escapeHtml(hex)}</code><br>${contrastRatio(hex, '#ffffff').toFixed(1)}:1 on white</figcaption>
        </figure>`
      )
      .join('')}
  </div>
</body>
</html>
`;
}

function main() {
  const src = path.join(here, '..', 'src', 'tokens.json');
  const dist = path.join(here, '..', 'dist');
  const doc = JSON.parse(readFileSync(src, 'utf8'));
  mkdirSync(dist, { recursive: true });
  writeFileSync(path.join(dist, 'contrast-report.html'), renderContrastReport(doc));
  console.log('[tokens] dist/contrast-report.html generated.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
