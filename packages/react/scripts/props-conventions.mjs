/**
 * Props conventions — T4.2
 *
 * Fails when a public component source breaks the fixed prop vocabulary:
 *  - onChange typed as an event (it must receive the value, never the event)
 *  - onX props that are not inline function types
 *  - aliases of the vocabulary (isDisabled, dismissable, errorText, ...)
 *  - `open` without `onOpenChange`
 *  - `defaultOpen` without `open` + `onOpenChange`
 *  - `defaultValue` without `onChange`
 *  - `any` inside an exported Props interface
 *
 * Runs as a test (pnpm test) and therefore is in CI.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/** Aliases the vocabulary forbids. */
export const BANNED_ALIASES = new Map([
  ['isDisabled', 'disabled'],
  ['isOpen', 'open'],
  ['isLoading', 'loading'],
  ['isChecked', 'checked'],
  ['isInvalid', 'invalid/error'],
  ['isRequired', 'required'],
  ['dismissable', 'dismissible'],
  ['errorText', 'error'],
  // `errorMessage` is the documented companion of a boolean `error`: not an alias any more
  ['onValueChange', 'onChange'],
  ['onUpdate', 'onChange'],
  ['readonly', 'readOnly']
]);

const INTERFACE_RE = /export interface (\w+Props)[^{]*\{([\s\S]*?)\n\}/g;
const PROP_LINE_RE = /^\s*([A-Za-z_$][\w$]*)\??\s*:\s*(.+);\s*$/;

/** on* names that are labels/content, not handlers (documented exceptions). */
const NON_HANDLER_ON_PROPS = new Set(['onLabel']);

/** Pure validator over one source string (exported for the unit fixtures). */
export function checkSource(source, { file = 'source.tsx' } = {}) {
  const problems = [];
  const report = (message) => problems.push(`[${file}] ${message}`);

  for (const match of source.matchAll(INTERFACE_RE)) {
    const interfaceName = match[1];
    const body = match[2];
    const props = new Map();

    // Top-level props only: nested object types (texts, slots) are not props.
    let depth = 0;
    for (const line of body.split('\n')) {
      if (depth === 0) {
        const prop = PROP_LINE_RE.exec(line);
        if (prop) props.set(prop[1], prop[2]);
      }
      depth += (line.match(/\{/g) ?? []).length - (line.match(/\}/g) ?? []).length;
      if (depth < 0) depth = 0;
    }

    // An internal dialog frame closes through onRequestClose instead of onOpenChange.
    const closeRequestContract = props.has('onRequestClose');

    for (const [name, type] of props) {
      const alias = BANNED_ALIASES.get(name);
      if (alias) report(`${interfaceName}: prop alias "${name}" — use "${alias}"`);

      if (name === 'onChange') {
        if (/ChangeEvent|\bEvent<|\(\s*event\s*[:,)]/.test(type)) {
          report(`${interfaceName}: onChange must receive the value, not the event`);
        }
        continue;
      }

      if (/^on[A-Z]/.test(name) && !NON_HANDLER_ON_PROPS.has(name) && !/^\s*\(/.test(type)) {
        report(`${interfaceName}: ${name} must be a function type (inline "(…) => …")`);
      }

      if (/\bany\b/.test(type)) {
        report(`${interfaceName}: prop "${name}" uses "any" — type it`);
      }
    }

    if (props.has('open') && !props.has('onOpenChange') && !closeRequestContract) {
      report(`${interfaceName}: open without onOpenChange (controlled overlay contract)`);
    }
    if (
      props.has('defaultOpen') &&
      (!props.has('open') || !props.has('onOpenChange')) &&
      !closeRequestContract
    ) {
      report(`${interfaceName}: defaultOpen requires open and onOpenChange`);
    }
    if (props.has('defaultValue') && !props.has('onChange')) {
      report(`${interfaceName}: defaultValue requires onChange`);
    }
  }

  return problems;
}

function scriptDirectory() {
  try {
    if (import.meta.url.startsWith('file:')) {
      return path.dirname(fileURLToPath(import.meta.url));
    }
  } catch {
    /* fall through — vitest exposes a non-file URL */
  }
  return path.resolve(process.cwd(), 'scripts');
}

/** Scans every public component source (src/*.tsx, stories excluded). */
export function checkPropsConventions() {
  const srcDir = path.resolve(scriptDirectory(), '..', 'src');
  if (!existsSync(srcDir)) return [];
  const problems = [];
  for (const entry of readdirSync(srcDir).sort()) {
    if (!entry.endsWith('.tsx')) continue;
    if (entry.includes('.stories.')) continue;
    const file = path.join(srcDir, entry);
    problems.push(...checkSource(readFileSync(file, 'utf8'), { file: entry }));
  }
  return problems;
}
