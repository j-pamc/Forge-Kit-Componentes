/**
 * T1.5 — license/snippet scan over the changed source files (ScanCode, ADR-0005).
 *
 * Usage:
 *   node scripts/snippet-scan.mjs --from-git origin/main
 *   node scripts/snippet-scan.mjs path/to/file.ts path/to/other.css
 *
 * The whole-repository scan is intentionally not used: ScanCode is slow on the
 * full tree. CI scans only the files changed by the PR/commit, which is where a
 * new copied snippet can appear. Findings are reviewed by a human; forbidden
 * licenses and unknown expressions fail the job.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CODE = /\.(?:ts|tsx|js|jsx|mjs|cjs|css|cs|razor)$/i;
const FORBIDDEN = /(?:^|[-_ ])(?:a?gpl|lgpl|sspl|busl|proprietary|commercial|unknown)/i;

/** True for an expression that must be reviewed or rejected by T1.5. */
export function isForbidden(expression) {
  return FORBIDDEN.test(expression);
}

function changedFiles(base) {
  const output = execFileSync('git', ['diff', '--name-only', '--diff-filter=ACMR', base, 'HEAD'], {
    encoding: 'utf8'
  });
  return output.split(/\r?\n/).filter(Boolean);
}

function selected(args) {
  const gitIndex = args.indexOf('--from-git');
  if (gitIndex !== -1) {
    const base = args[gitIndex + 1];
    if (!base) throw new Error('--from-git needs a base revision');
    return changedFiles(base);
  }
  return args;
}

function main() {
  const files = selected(process.argv.slice(2))
    .map((file) => path.normalize(file))
    .filter((file) => CODE.test(file) && existsSync(file));

  if (files.length === 0) {
    console.log('[snippets] no changed source files to scan.');
    return;
  }

  const scancode = process.env.SCANCODE_BIN || 'scancode';
  const work = mkdtempSync(path.join(tmpdir(), 'fkc-snippets-'));
  const output = path.join(work, 'scan.json');

  try {
    execFileSync(scancode, ['--license', '--copyright', '--json-pp', output, '--', ...files], {
      encoding: 'utf8',
      stdio: 'pipe'
    });
  } catch (error) {
    console.error('[snippets] ScanCode failed. Is it installed (ADR-0005)?');
    console.error(String(error.stderr ?? error.message).slice(0, 2000));
    process.exitCode = 1;
    return;
  }

  const scan = JSON.parse(readFileSync(output, 'utf8'));
  const findings = [];
  for (const file of scan.files ?? []) {
    const expressions = new Set();
    for (const detection of file.license_detections ?? []) {
      if (detection.license_expression) expressions.add(detection.license_expression);
    }
    for (const license of file.licenses ?? []) {
      if (license.key) expressions.add(license.key);
    }
    for (const expression of expressions) {
      if (isForbidden(expression)) findings.push({ file: file.path, expression });
    }
  }

  rmSync(work, { recursive: true, force: true });

  if (findings.length > 0) {
    console.error('[snippets] forbidden or unknown license expressions:');
    for (const finding of findings) console.error(`  - ${finding.file}: ${finding.expression}`);
    process.exitCode = 1;
    return;
  }

  console.log(`[snippets] ${files.length} changed source file(s) scanned; no forbidden licenses.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
