/**
 * Generates apps/site/lib/api.generated.json: one API record per public component, built from
 * the TypeScript props interface (names, types, optionality, JSDoc, defaults) plus the committed
 * component.json contract (parts, tokens, texts, data attributes). R8: the site never lists a prop
 * the code does not have. Run: pnpm api:site   Check only: pnpm api:site --check
 */
import { listDir } from './lib/list-dir.mjs';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { members } from './lib/ts-members.mjs';
import { examplesFromStories } from './lib/story-examples.mjs';
import { propMatrix, typeAliases } from './lib/prop-matrix.mjs';
import { createTsReader } from './lib/ts-api.mjs';
import { publicText } from './lib/public-text.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'packages/react/src');
const out = path.join(root, 'apps/site/lib/api.generated.json');
const tsReader = createTsReader(src);

const files = [];
(function walk(dir) {
  for (const e of listDir(dir)) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.tsx?$/.test(e.name) && !/\.(stories|test)\./.test(e.name)) files.push(p);
  }
})(src);
const texts = new Map(files.map((f) => [f, readFileSync(f, 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10))]));

const index = readFileSync(path.join(src, 'index.ts'), 'utf8');
const names = new Set();
for (const m of index.matchAll(/export\s*\{([^}]*)\}\s*from/g)) {
  for (let part of m[1].split(',')) {
    part = part.trim();
    if (!part || part.startsWith('type ')) continue;
    const n = part.split(/\s+as\s+/).pop().trim();
    if (/^[A-Z]/.test(n)) names.add(n);
  }
}

/** Subpath entries (ADR-0006): src/entries/<name>.ts is published as @forgekc/react/<name>. */
const entryOf = new Map();
const entriesDir = path.join(src, 'entries');
if (existsSync(entriesDir)) {
  for (const file of listDir(entriesDir).map((e) => e.name).filter((f) => f.endsWith('.ts'))) {
    const text = readFileSync(path.join(entriesDir, file), 'utf8');
    for (const m of text.matchAll(/export\s*\{([^}]*)\}\s*from/g)) {
      for (let part of m[1].split(',')) {
        part = part.trim();
        if (!part || part.startsWith('type ')) continue;
        const n = part.split(/\s+as\s+/).pop().trim();
        if (/^[A-Z]/.test(n)) {
          names.add(n);
          entryOf.set(n, '@forgekc/react/' + file.slice(0, -3));
        }
      }
    }
  }
}

function findInterface(typeName) {
  for (const [file, t] of texts) {
    const re = new RegExp('(?:export[ ]+)?(?:interface|type)[ ]+' + typeName + '(?![A-Za-z0-9_])([^{=;]*)(?:=[ ]*([^{;]*))?[{]');
    const m = re.exec(t);
    if (!m) continue;
    let i = m.index + m[0].length, depth = 1, body = '';
    while (i < t.length && depth) {
      const c = t[i];
      if (c === '{') depth++;
      if (c === '}') depth--;
      if (depth) body += c;
      i++;
    }
    return { file, body, head: (m[1] + ' ' + (m[2] ?? '')).trim().replace(/\s+/g, ' ') };
  }
  return null;
}

/** Index of the text right after the balanced bracket that opens at `start`. */
function closeOf(text, start) {
  const open = text[start];
  const close = { '{': '}', '<': '>', '(': ')', '[': ']' }[open];
  let depth = 0;
  for (let i = start; i < text.length; i += 1) {
    if (text[i] === open) depth += 1;
    else if (text[i] === close && !(close === '>' && text[i - 1] === '=')) {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return text.length;
}

/** `import { A as B } from './x'` in `file`: B -> { name: A, file: resolved path }. */
function importedAs(file, local) {
  const text = texts.get(file) ?? '';
  for (const m of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*'([^']+)'/g)) {
    for (let part of m[1].split(',')) {
      part = part.trim().replace(/^type\s+/, '');
      const [original, alias] = part.split(/\s+as\s+/).map((x) => x.trim());
      if ((alias ?? original) !== local) continue;
      if (!m[2].startsWith('.')) return null;
      const base = path.resolve(path.dirname(file), m[2]);
      for (const candidate of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), path.join(base, 'index.tsx')]) {
        if (texts.has(candidate)) return { name: original, file: candidate };
      }
      return null;
    }
  }
  return null;
}

/** Where `typeName` is declared, looking in `file` first, then through its imports, then anywhere. */
function declarationOf(typeName, file) {
  // Declarations start a line; `import { type X }` must not count as one.
  const re = new RegExp('^(?:export[ ]+)?(interface|type)[ ]+' + typeName + '(?![A-Za-z0-9_])(?:<[^>{=]*>)?([^{=;]*)(=)?', 'm');
  const search = (f) => {
    const t = texts.get(f);
    const m = t && re.exec(t);
    return m ? { file: f, text: t, kind: m[1], head: m[2].trim(), at: m.index + m[0].length } : null;
  };
  if (file) {
    const local = search(file);
    if (local) return local;
    const imported = importedAs(file, typeName);
    if (imported) return declarationOf(imported.name, imported.file);
  }
  for (const f of texts.keys()) {
    const found = search(f);
    if (found) return found;
  }
  return null;
}

/** The named types and inline object bodies of a type expression, with the keys an Omit removes. */
function partsOf(expression) {
  const refs = [];
  const bodies = [];
  let i = 0;
  while (i < expression.length) {
    const c = expression[i];
    if (c === '{') {
      const end = closeOf(expression, i);
      bodies.push(expression.slice(i + 1, end - 1));
      i = end;
      continue;
    }
    const id = /^[A-Za-z_$][A-Za-z0-9_$.]*/.exec(expression.slice(i));
    if (id) {
      const name = id[0];
      i += name.length;
      if (expression[i] === '<') {
        const end = closeOf(expression, i);
        const args = expression.slice(i + 1, end - 1);
        i = end;
        if (name === 'Omit' || name === 'Pick') {
          const comma = (() => {
            let depth = 0;
            for (let k = 0; k < args.length; k += 1) {
              if ('<{(['.includes(args[k])) depth += 1;
              else if ('>})]'.includes(args[k]) && args[k - 1] !== '=') depth -= 1;
              else if (args[k] === ',' && depth === 0) return k;
            }
            return -1;
          })();
          const inner = partsOf(comma < 0 ? args : args.slice(0, comma));
          const keys = comma < 0 ? [] : [...args.slice(comma + 1).matchAll(/'([^']+)'/g)].map((k) => k[1]);
          for (const ref of inner.refs) refs.push({ ...ref, omit: name === 'Omit' ? [...(ref.omit ?? []), ...keys] : ref.omit, pick: name === 'Pick' ? keys : ref.pick });
          bodies.push(...inner.bodies);
        }
        continue;
      }
      refs.push({ name });
      continue;
    }
    i += 1;
  }
  return { refs, bodies };
}

/** Library types only: DOM and React attribute types are not listed as component props. */
const isLibraryType = (name) => /Props$|Props[A-Z]|Options$/.test(name) && !/^(React\.|HTML|SVG|Aria|DOM)/.test(name) && !name.startsWith('React');

/**
 * Members of a props type, following `extends`, intersections, unions, Omit/Pick and import
 * aliases, so `type XProps = Base & { … }` or `A | B` lists every prop, not only the last literal.
 */
function propsMembers(typeName, file, seen = new Set()) {
  const key = typeName + '@' + (file ?? '');
  if (seen.has(key)) return [];
  seen.add(key);
  const found = declarationOf(typeName, file);
  if (!found) return [];
  const own = [];
  const nested = [];
  if (found.kind === 'interface') {
    const open = found.text.indexOf('{', found.at);
    own.push(...members(found.text.slice(open + 1, closeOf(found.text, open) - 1)));
    const ext = found.head.startsWith('extends ') ? found.head.slice(8) : '';
    nested.push(...partsOf(ext).refs);
  } else {
    let end = found.at;
    let depth = 0;
    for (; end < found.text.length; end += 1) {
      const ch = found.text[end];
      if ('{<(['.includes(ch)) depth += 1;
      else if ('}>)]'.includes(ch) && !(ch === '>' && found.text[end - 1] === '=')) depth -= 1;
      else if (ch === ';' && depth === 0) break;
      else if (ch === '\n' && depth === 0 && /^\n(export|type|interface|const|function|\/\*\*)/.test(found.text.slice(end, end + 12))) break;
    }
    const parts = partsOf(found.text.slice(found.at, end));
    for (const body of parts.bodies) own.push(...members(body));
    nested.push(...parts.refs);
  }
  const result = new Map(own.map((p) => [p.name, p]));
  for (const ref of nested) {
    if (!isLibraryType(ref.name) && !declarationOf(ref.name, found.file)?.file.startsWith(src)) continue;
    if (!isLibraryType(ref.name)) continue;
    for (const p of propsMembers(ref.name, found.file, seen)) {
      if (ref.omit?.includes(p.name)) continue;
      if (ref.pick && !ref.pick.includes(p.name)) continue;
      if (!result.has(p.name)) result.set(p.name, p);
    }
  }
  return [...result.values()];
}

/** Defaults written in the component's parameter destructuring: `    name = value,`. */
function parameterDefaults(source, component) {
  const result = new Map();
  const all = source.split(String.fromCharCode(10));
  const start = all.findIndex((l) => l.includes('function ' + component + '(') || l.includes('function ' + component + '<') || l.startsWith('export const ' + component + ' ') || l.includes('const ' + component + ' = '));
  if (start < 0) return result;
  for (let k = start + 1; k < all.length; k += 1) {
    const line = all[k];
    if (line.startsWith('  }') || line.startsWith('}')) break;
    const m = /^[ ]{2,4}([A-Za-z_$][A-Za-z0-9_$]*)[ ]*=[ ]*(.+?),?[ ]*$/.exec(line);
    if (m) result.set(m[1], m[2]);
  }
  return result;
}

/** Purpose, behaviour rules and a11y checklist from spec/components/<Name>.md (single source for the site). */
function specSections(name) {
  const file = path.join(root, 'spec/components', name + '.md');
  if (!existsSync(file)) return null;
  const lines = readFileSync(file, 'utf8').split(String.fromCharCode(10)).map((l) => l.split(String.fromCharCode(13)).join(''));
  const sections = {};
  let key = null;
  for (const line of lines) {
    const h = /^## [0-9]+[.] (.*)$/.exec(line);
    if (h) {
      const title = h[1].toLowerCase();
      key = title.startsWith('purpose') ? 'purpose' : title.startsWith('behav') ? 'behavior' : title.startsWith('a11y') ? 'a11y' : null;
      if (key) sections[key] = [];
      continue;
    }
    if (key && line.trim() !== '') sections[key].push(line.trim());
  }
  const items = (arr = []) => {
    const bullets = arr
      .filter((l) => /^([0-9]+[.]|[-*]) /.test(l))
      .map((l) => l.replace(/^([0-9]+[.]|[-*]) /, ''));
    if (bullets.length > 0) return bullets;
    // Some specs describe a11y in prose: keep it as sentence-sized checklist items.
    const prose = arr.filter((l) => !l.startsWith('```')).join(' ').replace(/\s+/g, ' ').trim();
    if (!prose) return [];
    return prose
      .split(/(?<=[.!?;])\s+/)
      .map((sentence) => sentence.trim())
      .filter(Boolean);
  };
  return {
    purpose: publicText((sections.purpose ?? []).map((l) => l.replace(/^[-*] /, '')).join(' ')),
    behavior: items(sections.behavior).map(publicText).filter(Boolean),
    a11y: items(sections.a11y).map(publicText).filter(Boolean)
  };
}

/** Notes column of the spec props table: { propName: note }. Fallback when the code has no JSDoc. */
function specPropNotes(name) {
  const file = path.join(root, 'spec/components', name + '.md');
  const notes = new Map();
  if (!existsSync(file)) return notes;
  const BS = String.fromCharCode(92);
  const NL = String.fromCharCode(10);
  const CR = String.fromCharCode(13);
  for (const raw of readFileSync(file, 'utf8').split(NL)) {
    const line = raw.split(CR).join('').trim();
    if (!line.startsWith('|')) continue;
    const cells = line.split(BS + '|').join('').split('|').slice(1, -1).map((c) => c.split('').join('|').trim());
    if (cells.length < 4) continue;
    const note = cells[cells.length - 1];
    if (!note || note === '—' || /^-+$/.test(note) || note.toLowerCase() === 'notes') continue;
    const names = cells[0].split('`').join('').split('/').flatMap((n) => n.split(',')).map((n) => n.trim().replace('?', '')).filter((n) => /^[A-Za-z][A-Za-z0-9]*$/.test(n));
    // One note for a row that lists several props belongs to the prop it names, not to all of them.
    const mentions = (n) => note.split('`' + n + '`').length > 1 || note.split(' ' + n + ' ').length > 1;
    for (const n of names) if (!notes.has(n) && (names.length === 1 || mentions(n))) notes.set(n, note);
  }
  return notes;
}

/** Conventions that hold for every component that has the prop. Used last. */
const CONVENTIONS = {
  className: 'Extra class on the root element.',
  children: 'Content of the component.',
  open: 'Controlled open state; pair with onOpenChange.',
  defaultOpen: 'Initial open state when uncontrolled.',
  onOpenChange: 'Called with the next open state.',
  disabled: 'Disables the component.',
  texts: 'Per-instance text overrides; context texts and built-in defaults apply to the keys you omit.',
  'aria-label': 'Accessible name when there is no visible label.'
};

/** event: a callback prop (onX with a function type); slot: content props (ReactNode, ReactElement, children); prop: the rest. */
function kindOf(p) {
  if (/^on[A-Z]/.test(p.name) && p.type.includes('=>')) return 'event';
  if (p.name === 'children' || /(^|[^A-Za-z])(ReactNode|ReactElement|JSX[.]Element)([^A-Za-z]|$)/.test(p.type)) return 'slot';
  return 'prop';
}

const storyFiles = listDir(src).map((e) => e.name).filter((f) => f.endsWith('.stories.tsx'));
const storySources = storyFiles.map((f) => readFileSync(path.join(src, f), 'utf8'));
const manualExamples = JSON.parse(readFileSync(path.join(root, 'spec/examples.json'), 'utf8'));
/** Up to 12 examples: literal-args stories first, then the hand-written ones from spec/examples.json. */
function examplesOf(component) {
  let fromStories = [];
  for (const code of storySources) {
    const found = examplesFromStories(code, component);
    if (found) {
      fromStories = found;
      break;
    }
  }
  const taken = new Set(fromStories.map((e) => e.name));
  const manual = (manualExamples[component] ?? []).filter((e) => !taken.has(e.name));
  return [...fromStories, ...manual].slice(0, 12);
}

const aliases = typeAliases([...texts.values()]);

/** Classes and custom properties that really exist in the component's stylesheet (the override surface). */
function cssOf(component) {
  const kebab = component.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const file = path.join(root, 'packages/styles/src/components', kebab + '.css');
  if (!existsSync(file)) return null;
  const text = readFileSync(file, 'utf8');
  const classes = [...new Set(text.match(/[.]fkc-[a-z0-9_-]+/g) ?? [])].map((c) => c.slice(1)).sort();
  const tokens = [...new Set(text.match(/--fkc-[a-z0-9-]+(?=\s*:)/g) ?? [])].sort();
  const attributes = [...new Set([...text.matchAll(/\[(data-fkc-[a-z0-9-]+)(?:="([^"]*)")?\]/g)].map((m) => (m[2] === undefined ? m[1] : m[1] + '=' + m[2])))].sort();
  return { file: 'packages/styles/src/components/' + kebab + '.css', classes, tokens, attributes };
}

const defaultsCache = new Map();
function defaultsOf(component) {
  if (!defaultsCache.has(component)) {
    let found = new Map();
    for (const t of texts.values()) {
      const d = parameterDefaults(t, component);
      if (d.size > found.size) found = d;
    }
    defaultsCache.set(component, found);
  }
  return defaultsCache.get(component);
}

const api = {};
for (const name of [...names].sort()) {
  const found = findInterface(`${name}Props`);
  const dir = path.join(src, name);
  const contractFile = path.join(dir, 'component.json');
  const contract = existsSync(contractFile) ? JSON.parse(readFileSync(contractFile, 'utf8')) : null;
  let props = [];
  const notes = specPropNotes(name);
  let extendsList = [];
  const declared = declarationOf(`${name}Props`);
  const typed = tsReader.propsOf(name);
  if (typed.props.length > 0) {
    props = typed.props.map((p) => {
      const def = defaultsOf(name).get(p.name) ?? null;
      return {
        name: p.name,
        kind: kindOf(p),
        type: p.type,
        required: !p.optional,
        default: def ?? null,
        description: publicText(p.doc || notes.get(p.name) || CONVENTIONS[p.name] || '')
      };
    });
    extendsList = typed.extends;
  } else if (found || declared) {
    props = propsMembers(`${name}Props`, (found ?? declared).file).map((p) => {
      const def = defaultsOf(name).get(p.name) ?? null;
      return { name: p.name, kind: kindOf(p), type: p.type, required: !p.optional, default: def ?? null, description: publicText(p.doc || notes.get(p.name) || CONVENTIONS[p.name] || '') };
    });
    extendsList = found?.head.startsWith('extends ') ? [found.head.slice(8).trim()] : [];
  }
  const examples = examplesOf(name).filter((example) => props.filter((p) => p.required && p.kind !== 'slot').every((p) => p.name in example.args));
  api[name] = {
    entry: entryOf.get(name) ?? '@forgekc/react',
    spec: specSections(name),
    css: cssOf(name),
    examples,
    matrix: propMatrix(props, examples[0]?.args, aliases),
    props,
    extends: extendsList,
    contract: contract && {
      tier: contract.tier,
      element: contract.element,
      parts: contract.parts ?? [],
      variants: contract.variants ?? [],
      tones: contract.tones ?? [],
      sizes: contract.sizes ?? [],
      states: contract.states ?? [],
      dataAttributes: contract.dataAttributes ?? [],
      tokens: contract.tokens ?? [],
      texts: contract.texts ?? [],
      shortcuts: contract.shortcuts ?? [],
      primitives: contract.primitives ?? [],
      spec: contract.spec ?? null
    }
  };
}

/** Every hand-written example must point at a real contract and only use real props (R8). */
function validateExamples() {
  const problems = [];
  for (const [component, list] of Object.entries(manualExamples)) {
    if (component.startsWith('$')) continue;
    const entry = api[component];
    if (!entry) {
      problems.push(`${component}: no component contract`);
      continue;
    }
    const known = new Set(entry.props.map((prop) => prop.name));
    for (const example of list) {
      for (const arg of Object.keys(example.args ?? {})) {
        // Slot content and ARIA/data passthrough are valid without being declared props.
        if (arg === 'children' || arg.startsWith('data-') || arg.startsWith('aria-')) continue;
        if (!known.has(arg)) problems.push(`${component}/${example.name}: unknown prop "${arg}"`);
      }
    }
  }
  if (problems.length > 0) {
    console.error('[api] invalid spec/examples.json entries:');
    for (const problem of problems) console.error('  - ' + problem);
    process.exit(1);
  }
}

validateExamples();

const next = JSON.stringify(api, null, 2) + '\n';
if (process.argv.includes('--check')) {
  const current = existsSync(out) ? readFileSync(out, 'utf8') : '';
  if (current !== next) {
    console.error('[api] apps/site/lib/api.generated.json is stale — run: pnpm api:site');
    process.exit(1);
  }
  console.log('[api] up to date —', Object.keys(api).length, 'components');
} else {
  writeFileSync(out, next);
  const withProps = Object.values(api).filter((a) => a.props.length).length;
  console.log(`[api] ${Object.keys(api).length} components, ${withProps} with props -> ${path.relative(root, out)}`);
}
