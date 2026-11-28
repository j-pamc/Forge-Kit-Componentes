/**
 * Component conformance — T4.3
 *
 * Reads each packages/<pkg>/src/<Name>/component.json and fails if:
 *  - required fields (REQUIRED, in sync with spec/component.schema.json)
 *  - complete provenance (authors, date, declaration, references, assistedBy)
 *  - corresponding spec exists (spec/components/<Name>.md)
 *  - correct configKey (components.defaults.<Name>)
 *  - declared tokens exist in the CSS bundle and follow the grammar
 *  - parts have a class in the CSS (.<kebab> and .<kebab>__<part>)
 *  - dataAttributes follow the data-fkc-* pattern and are selectable in the CSS
 *  - texts registered in spec/messages.en.json
 *
 * Runs as a test (pnpm test) and therefore is in CI.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REQUIRED = [
  'name',
  'tier',
  'element',
  'parts',
  'variants',
  'sizes',
  'states',
  'dataAttributes',
  'tokens',
  'texts',
  'shortcuts',
  'primitives',
  'configKey',
  'specSources',
  'spec',
  'provenance'
];

const TIERS = new Set(['A', 'B', 'C']);
const ARRAY_FIELDS = [
  'parts',
  'variants',
  'sizes',
  'states',
  'dataAttributes',
  'tokens',
  'texts',
  'shortcuts',
  'primitives',
  'specSources'
];
const DATA_ATTR = /^data-fkc-[a-z]+(-[a-z]+)*$/;

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @param {object} contract parsed component.json
 * @param {{ css: string, messages: Record<string, string>, specExists: (p: string) => boolean }} ctx
 * @returns {string[]} problems (empty = conformant)
 */
export function checkContract(contract, ctx) {
  const problems = [];

  for (const key of REQUIRED) {
    if (!(key in contract)) problems.push(`missing required field "${key}"`);
  }

  if ('tier' in contract && !TIERS.has(contract.tier)) {
    problems.push(`invalid tier "${contract.tier}" (expected A|B|C)`);
  }

  for (const key of ARRAY_FIELDS) {
    if (key in contract && !Array.isArray(contract[key])) problems.push(`"${key}" must be an array`);
  }

  const prov = contract.provenance;
  if (prov) {
    if (!Array.isArray(prov.authors) || prov.authors.length === 0)
      problems.push('provenance.authors empty or missing');
    if (!prov.date) problems.push('provenance.date missing');
    if (!prov.declaration) problems.push('provenance.declaration missing');
    if (!Array.isArray(prov.referencesConsulted) || prov.referencesConsulted.length === 0)
      problems.push('provenance.referencesConsulted empty or missing');
    if (!('assistedBy' in prov)) problems.push('provenance.assistedBy missing');
  }

  if ('spec' in contract && !ctx.specExists(contract.spec)) {
    problems.push(`missing spec: ${contract.spec}`);
  }

  if ('configKey' in contract && contract.configKey !== `components.defaults.${contract.name}`) {
    problems.push(`wrong configKey: ${contract.configKey} (expected components.defaults.${contract.name})`);
  }

  for (const token of contract.tokens ?? []) {
    if (typeof token !== 'string' || !token.startsWith('--fkc-')) {
      problems.push(`token outside the grammar: ${token}`);
      continue;
    }
    if (!new RegExp(`${escRe(token)}\\s*:`).test(ctx.css)) {
      problems.push(`declared token without a CSS declaration: ${token}`);
    }
  }

  const base = kebab(contract.name ?? '');
  for (const part of contract.parts ?? []) {
    const cls = part === 'root' ? `.fkc-${base}` : `.fkc-${base}__${part}`;
    if (!ctx.css.includes(cls)) problems.push(`part "${part}" without a class in the CSS: ${cls}`);
  }

  for (const attr of contract.dataAttributes ?? []) {
    if (!DATA_ATTR.test(attr)) {
      problems.push(`dataAttribute outside the data-fkc-* pattern: ${attr}`);
      continue;
    }
    if (!ctx.css.includes(`[${attr}=`) && !ctx.css.includes(`[${attr}]`)) {
      problems.push(`selectable dataAttribute missing from the CSS: ${attr}`);
    }
  }

  for (const key of contract.texts ?? []) {
    if (!Object.hasOwn(ctx.messages, key)) {
      problems.push(`text outside spec/messages.en.json: ${key}`);
    }
  }

  return problems;
}

/** Under node (direct script) uses import.meta.url; under vitest/vite (non-file scheme) uses the cwd. */
function resolveRoots() {
  let scriptDir = null;
  try {
    const url = new URL(import.meta.url);
    if (url.protocol === 'file:') scriptDir = path.dirname(fileURLToPath(url));
  } catch {
    /* transformed environment */
  }
  if (!scriptDir) scriptDir = path.join(process.cwd(), 'scripts');
  const pkgRoot = path.resolve(scriptDir, '..');
  const repoRoot = path.resolve(pkgRoot, '..', '..');
  return { pkgRoot, repoRoot };
}

/** Runs over packages/<pkg>/src/<Name>/component.json (pkg = the script's directory). */
export function checkPackage() {
  const { pkgRoot, repoRoot } = resolveRoots();
  const srcDir = path.join(pkgRoot, 'src');

  const require = createRequire(import.meta.url);
  const css = readFileSync(require.resolve('@forgekc/styles'), 'utf8');
  const messages = JSON.parse(
    readFileSync(path.join(repoRoot, 'spec', 'messages.en.json'), 'utf8')
  );

  const ctx = {
    css,
    messages,
    specExists: (p) => existsSync(path.join(repoRoot, p))
  };

  const problems = [];
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(srcDir, entry.name, 'component.json');
    if (!existsSync(file)) continue;
    const rel = path.join('src', entry.name, 'component.json').replaceAll('\\', '/');
    const contract = JSON.parse(readFileSync(file, 'utf8'));
    if (contract.name !== entry.name) {
      problems.push({ file: rel, message: `name "${contract.name}" does not match folder "${entry.name}"` });
    }
    for (const message of checkContract(contract, ctx)) {
      problems.push({ file: rel, message });
    }
  }
  return problems;
}

function main() {
  const problems = checkPackage();
  if (problems.length > 0) {
    console.error('[conformance] FAILED:');
    for (const p of problems) console.error(`  - ${p.file}: ${p.message}`);
    process.exit(1);
  }
  console.log('[conformance] OK — all components meet the contract.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
