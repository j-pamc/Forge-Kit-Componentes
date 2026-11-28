/**
 * Generates packages/core/src/messages.generated.ts from spec/messages.en.json (T3.5): the English
 * defaults live in one registry that @forgekc/core owns and every component reads.
 * Run: pnpm messages   Check only: pnpm messages --check
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'spec/messages.en.json');
const out = path.join(root, 'packages/core/src/messages.generated.ts');

const registry = JSON.parse(readFileSync(source, 'utf8'));
const entries = Object.entries(registry).filter(([key]) => !key.startsWith('$'));
const NL = String.fromCharCode(10);
const body = entries.map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(',' + NL);
const next = [
  '// GENERATED from spec/messages.en.json by scripts/gen-messages.mjs; do not edit by hand.',
  'export const defaultMessages = {',
  body,
  '} as const;',
  ''
].join(NL);

if (process.argv.includes('--check')) {
  const current = existsSync(out) ? readFileSync(out, 'utf8').split(String.fromCharCode(13, 10)).join(NL) : '';
  if (current !== next) {
    console.error('[messages] packages/core/src/messages.generated.ts is stale — run: pnpm messages');
    process.exit(1);
  }
  console.log('[messages] up to date —', entries.length, 'keys');
} else {
  writeFileSync(out, next);
  console.log('[messages]', entries.length, 'keys ->', path.relative(root, out));
}
