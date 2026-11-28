/**
 * Release guard (T1.7): the git tag must match the fixed-group version.
 *
 * Usage: node scripts/check-release-version.mjs v1.2.3
 *
 * The five public packages share one version (.changeset/config.json, fixed
 * group). If they drift or the tag does not match, the release stops before
 * anything is published.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const packagesDir = path.join(repo, 'packages');

export function releaseVersions(root = packagesDir) {
  const versions = new Map();
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const manifest = JSON.parse(readFileSync(path.join(root, entry.name, 'package.json'), 'utf8'));
    if (manifest.private) continue;
    versions.set(manifest.name, manifest.version);
  }
  return versions;
}

/** Returns the problems found; an empty array means the tag can be released. */
export function checkRelease(tag, versions) {
  const problems = [];
  const match = /^v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/.exec(tag);
  if (!match) problems.push(`tag "${tag}" is not v<semver>`);

  const unique = [...new Set(versions.values())];
  if (unique.length !== 1) {
    const detail = [...versions].map(([name, version]) => `${name}@${version}`).join(', ');
    problems.push(`fixed group is out of sync: ${detail}`);
  }
  if (match && unique.length === 1 && match[1] !== unique[0]) {
    problems.push(`tag ${tag} does not match the package version ${unique[0]}`);
  }
  return problems;
}

function main() {
  const tag = process.argv[2];
  if (!tag) {
    console.error('Usage: node scripts/check-release-version.mjs v<version>');
    process.exit(2);
  }
  const versions = releaseVersions();
  const problems = checkRelease(tag, versions);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`[release] ${problem}`);
    process.exit(1);
  }
  console.log(`[release] ${tag} matches ${versions.size} public packages at ${[...versions.values()][0]}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
