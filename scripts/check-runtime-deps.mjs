/**
 * T1.4 — dependency CI: ZERO runtime dependencies in the published packages.
 *
 * Policy: legal/licenses-policy.md, section 2.
 *  - `dependencies` in published packages: FORBIDDEN (zero runtime).
 *    The only foreseen exception (D13): optional sanitization adapter as an optional peer.
 *  - `peerDependencies`: allowed — they are the host framework (react, react,
 *    @angular/core...), defined by the app, not by us (they are not distributed by us).
 *
 * Fails (exit 1) if any published package declares `dependencies`.
 * Run: node scripts/check-runtime-deps.mjs
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(root, '..');
const errors = [];
const checked = [];

function checkJsPackage(pkgDir) {
  const manifestPath = path.join(pkgDir, 'package.json');
  if (!existsSync(manifestPath)) return;
  const pkg = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (pkg.private) return;
  checked.push(pkg.name);
  const deps = Object.keys(pkg.dependencies ?? {});
  if (deps.length > 0) {
    errors.push(`${pkg.name}: forbidden runtime dependencies -> ${deps.join(', ')}`);
  }
}

function checkCsproj(projDir) {
  const csproj = readdirSync(projDir).find((f) => f.endsWith('.csproj'));
  if (!csproj) return;
  const xml = readFileSync(path.join(projDir, csproj), 'utf8');
  const refs = [...xml.matchAll(/<PackageReference\s+Include="([^"]+)"/g)].map((m) => m[1]);
  // Optional: no direct NuGet reference in the Blazor packages (framework only).
  const blocked = refs.filter((r) => !r.startsWith('Microsoft.') && !r.startsWith('System.'));
  if (blocked.length > 0) {
    errors.push(`${csproj}: runtime PackageReference -> ${blocked.join(', ')}`);
  }
}

for (const dir of ['packages']) {
  const base = path.join(repo, dir);
  if (!existsSync(base)) continue;
  for (const entry of readdirSync(base, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pkgDir = path.join(base, entry.name);
    checkJsPackage(pkgDir);
    checkCsproj(pkgDir);
  }
}

if (errors.length > 0) {
  console.error('[check-runtime-deps] FAILED:');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log(`[check-runtime-deps] OK — ${checked.length} packages checked, zero runtime dependencies.`);
