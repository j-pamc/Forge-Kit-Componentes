/**
 * Customisation-contract checker for the conformance test.
 *
 * Every public component (a source file whose folder has a component.json) must:
 *  1. call `useDefaults('<Name>', props)` with its own name;
 *  2. call `useParts(…)`, or document in a comment why it has no parts;
 *  3. export `<Name>Props` including `PartsProps<…>` (through a local alias is fine).
 *
 * This is intentionally a static, source-text check: it is fast, has no build
 * step, and fails the same way in CI as it does locally.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** A public component source and the contract rules it currently breaks. */
export interface ComponentContract {
  name: string;
  /** Path relative to the source directory, e.g. `Button.tsx`. */
  file: string;
  problems: string[];
}

const IDENT = /[A-Za-z_$][\w$]*/g;

/**
 * Splits source into code and comments. Both strings keep the original length
 * and line breaks, so offsets stay meaningful; comments are replaced by spaces
 * in `code`. Strings are left untouched in both.
 */
export function splitCodeAndComments(source: string): { code: string; comments: string } {
  let code = '';
  let comments = '';
  let state: 'code' | 'line' | 'block' | 'single' | 'double' | 'template' = 'code';

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]!;
    const next = source[i + 1];

    if (state === 'line') {
      comments += char;
      code += char === '\n' ? '\n' : ' ';
      if (char === '\n') state = 'code';
      continue;
    }
    if (state === 'block') {
      comments += char;
      code += char === '\n' ? '\n' : ' ';
      if (char === '*' && next === '/') {
        comments += next;
        code += ' ';
        i += 1;
        state = 'code';
      }
      continue;
    }
    if (state === 'single' || state === 'double' || state === 'template') {
      code += char;
      comments += char === '\n' ? '\n' : ' ';
      if (char === '\\') {
        if (next !== undefined) {
          code += next;
          comments += next === '\n' ? '\n' : ' ';
          i += 1;
        }
      } else if (
        (state === 'single' && char === "'") ||
        (state === 'double' && char === '"') ||
        (state === 'template' && char === '`')
      ) {
        state = 'code';
      }
      continue;
    }

    if (char === '/' && next === '/') {
      comments += char + next;
      code += '  ';
      i += 1;
      state = 'line';
      continue;
    }
    if (char === '/' && next === '*') {
      comments += char + next;
      code += '  ';
      i += 1;
      state = 'block';
      continue;
    }
    if (char === "'") state = 'single';
    else if (char === '"') state = 'double';
    else if (char === '`') state = 'template';

    code += char;
    comments += char === '\n' ? '\n' : ' ';
  }

  return { code, comments };
}

interface Declaration {
  name: string;
  kind: 'interface' | 'type';
  text: string;
}

/** Index just after the `}` matching the `{` at `open`. */
function afterMatchingBrace(source: string, open: number): number {
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    const char = source[i];
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return source.length;
}

/** Index just after the `;` closing a type alias that starts after `from`. */
function afterTypeAlias(source: string, from: number): number {
  let braces = 0;
  let parens = 0;
  let brackets = 0;
  let angles = 0;
  for (let i = from; i < source.length; i += 1) {
    const char = source[i];
    if (char === '{') braces += 1;
    else if (char === '}') braces -= 1;
    else if (char === '(') parens += 1;
    else if (char === ')') parens -= 1;
    else if (char === '[') brackets += 1;
    else if (char === ']') brackets -= 1;
    else if (char === '<') angles += 1;
    else if (char === '>') angles = Math.max(0, angles - 1);
    else if (
      char === ';' &&
      braces === 0 &&
      parens === 0 &&
      brackets === 0 &&
      angles === 0
    ) {
      return i + 1;
    }
  }
  return source.length;
}

/** All local `interface X` and `type X = …` declarations in the file. */
function localDeclarations(code: string): Map<string, Declaration> {
  const declarations = new Map<string, Declaration>();
  // Line-anchored so `import { type PartsProps }` is not mistaken for a local type.
  const pattern = /(?:^|\n)[ \t]*(?:export\s+)?(interface|type)\s+([A-Za-z_$][\w$]*)/g;

  for (const match of code.matchAll(pattern)) {
    const kind = match[1] as 'interface' | 'type';
    const name = match[2]!;
    const start = match.index!;
    const bodyStart = kind === 'interface' ? code.indexOf('{', start) : code.indexOf('=', start);
    if (bodyStart < 0) continue;

    const end =
      kind === 'interface'
        ? afterMatchingBrace(code, bodyStart)
        : afterTypeAlias(code, bodyStart);

    if (!declarations.has(name)) {
      declarations.set(name, { name, kind, text: code.slice(start, end) });
    }
  }

  return declarations;
}

/** The exported `<Name>Props` declaration text, or undefined when absent. */
function exportedPropsText(code: string, name: string): string | undefined {
  const pattern = new RegExp(
    `export\\s+(?:interface|type)\\s+${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}Props\\b`
  );
  const match = pattern.exec(code);
  if (!match) return undefined;

  const declarations = localDeclarations(code);
  return declarations.get(`${name}Props`)?.text;
}

/**
 * True when the declaration reaches `PartsProps<` directly or through local
 * aliases. Interfaces are followed through their `extends` list; type aliases
 * through their whole right-hand side.
 */
function includesPartsProps(
  declaration: Declaration,
  declarations: Map<string, Declaration>,
  visited: Set<string>
): boolean {
  if (visited.has(declaration.name)) return false;
  visited.add(declaration.name);

  if (/\bPartsProps\s*</.test(declaration.text)) return true;

  let references: string;
  if (declaration.kind === 'interface') {
    const nameIndex = declaration.text.indexOf(declaration.name);
    const braceIndex = declaration.text.indexOf('{', nameIndex + declaration.name.length);
    references = declaration.text.slice(nameIndex + declaration.name.length, braceIndex);
  } else {
    const equalsIndex = declaration.text.indexOf('=');
    references = declaration.text.slice(equalsIndex + 1);
  }

  for (const match of references.matchAll(IDENT)) {
    const reference = match[0];
    if (reference === declaration.name) continue;
    const target = declarations.get(reference);
    if (target && includesPartsProps(target, declarations, visited)) return true;
  }

  return false;
}

/**
 * A comment line that mentions `useParts` together with a rationale ("not used",
 * "no parts", "without parts", "instead", "because", …) documents a component
 * that intentionally has no parts.
 */
function documentsNoParts(comments: string): boolean {
  const mentionsUseParts = /\buseParts\b/i;
  const rationale = /\b(?:no|not|never|without|instead|because|needed|applicable)\b/i;
  return comments
    .split('\n')
    .some((line) => mentionsUseParts.test(line) && rationale.test(line));
}

/**
 * Identifiers imported from another module (local components), as names rather than types.
 * A deprecated alias forwards to one of these; it does not own the rendered parts.
 */
function importedComponents(code: string): Set<string> {
  const names = new Set<string>();
  const pattern = /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+['"]\.[^'"]+['"]/g;
  for (const match of code.matchAll(pattern)) {
    for (const token of match[1]!.split(',')) {
      const identifier = token.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop()!.trim();
      if (/^[A-Z][\w$]*$/.test(identifier)) names.add(identifier);
    }
  }
  return names;
}

/**
 * A legacy name that forwards to another component but whose JSDoc predates the
 * `@deprecated` convention (the public Diagram passes its props to DiagramCore).
 * Like the annotated aliases below, it owns no contract of its own.
 */
const UNANNOTATED_LEGACY_ALIASES = new Set(['Diagram']);

/**
 * True when the exported component is an alias: its own JSDoc says `@deprecated` (or it is
 * one of the unannotated legacy aliases above) and its body renders a component imported
 * from another module. Such a name inherits the target component's customization contract,
 * so requiring `useDefaults`/`useParts`/`PartsProps` on the wrapper would be redundant.
 */
export function isDeprecatedAlias(name: string, source: string): boolean {
  const { code, comments } = splitCodeAndComments(source);
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const declaration = new RegExp(`export\\s+(?:const|function)\\s+${escaped}\\b`).exec(code);
  if (!declaration) return false;

  const before = comments.slice(0, declaration.index);
  const jsdocs = [...before.matchAll(/\/\*\*[\s\S]*?\*\//g)];
  const own = jsdocs.at(-1);
  const deprecated =
    (own !== undefined &&
      /@deprecated\b/.test(own[0]) &&
      // Nothing but whitespace and line comments between the JSDoc and the declaration:
      // the tag must describe this component, not merely its Props interface.
      before.slice(own.index! + own[0].length).replace(/\/\/[^\n]*/g, '').trim() === '') ||
    UNANNOTATED_LEGACY_ALIASES.has(name);
  if (!deprecated) return false;

  const body = code.slice(declaration.index);
  const imported = importedComponents(code);
  return [...body.matchAll(/<([A-Z][\w$]*)\b/g)].some(
    (match) => match[1] !== name && imported.has(match[1]!)
  );
}

/** Checks one component source against the three contract rules. */
export function checkComponentContract(name: string, source: string): string[] {
  const { code, comments } = splitCodeAndComments(source);
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const problems: string[] = [];

  // Deprecated aliases inherit the contract of the component they forward to.
  if (isDeprecatedAlias(name, source)) return problems;

  if (!new RegExp(`useDefaults\\s*\\(\\s*['"]${escaped}['"]`).test(code)) {
    problems.push(`rule useDefaults: does not call useDefaults('${name}', …) with its own name`);
  }

  const callsParts = /\buseParts\s*(?:<[^;\n]*>)?\s*\(/.test(code);
  if (!callsParts && !documentsNoParts(comments)) {
    problems.push('rule useParts: does not call useParts(…) and does not document why it has no parts');
  }

  const declarations = localDeclarations(code);
  const props = exportedPropsText(code, name);
  if (!props) {
    problems.push(`rule PartsProps: does not export ${name}Props`);
  } else {
    const declaration = declarations.get(`${name}Props`)!;
    if (!includesPartsProps(declaration, declarations, new Set())) {
      problems.push(`rule PartsProps: exported ${name}Props does not include PartsProps<…>`);
    }
  }

  return problems;
}

/** Every public component: a source file with a sibling `<Name>/component.json`. */
export function readComponentContracts(srcDir: string): ComponentContract[] {
  const files = readdirSync(srcDir);
  return readdirSync(srcDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => existsSync(path.join(srcDir, name, 'component.json')))
    .sort()
    .flatMap((name) => {
      const file =
        files.find((candidate) => candidate === `${name}.tsx`) ??
        files.find((candidate) => candidate.toLowerCase() === `${name}.tsx`.toLowerCase());
      if (!file) return [];

      const source = readFileSync(path.join(srcDir, file), 'utf8');
      return [{ name, file, problems: checkComponentContract(name, source) }];
    });
}

/**
 * T3A0 — `color` / `background` props on every component with a surface or text colour.
 *
 * Purely structural components carry no visible foreground or surface of their own, so they
 * are exempt. Everything else must declare `color`; components that draw a surface must also
 * declare `background`. Both props feed `--fkc-<name>-fg` / `--fkc-<name>-bg` (see color-props.ts).
 * Deprecated aliases are exempt because they inherit the target component's contract.
 */
export const COLOR_PROPS_EXEMPT: ReadonlySet<string> = new Set([
  'ButtonGroup',
  'Collapse',
  'Container',
  'Divider',
  'ErrorBoundary',
  'FieldGroup',
  'Form',
  'Grid',
  'GridItem',
  'LiveRegion',
  'Resizable',
  'ScrollArea',
  'SkipLink',
  'Spacer',
  'Stack',
  'VisuallyHidden'
]);

/** Components with a foreground colour but no surface of their own: only `color` is required. */
export const COLOR_PROPS_TEXT_ONLY: ReadonlySet<string> = new Set([
  'Breadcrumb',
  'EmptyState',
  'Heading',
  'Icon',
  'Image',
  'Kbd',
  'Label',
  'Link',
  'Nav',
  'Rating',
  'Scrollspy',
  'Sparkline',
  'Spinner',
  'Stepper',
  'Text',
  'Timeline'
]);

export interface ColorPropsContract {
  name: string;
  file: string;
  /** True when the component draws a surface and therefore needs `background` too. */
  needsBackground: boolean;
  problems: string[];
}

/**
 * The exported Props declaration plus every local declaration it references (an `extends`
 * clause or a type-alias union). Props are often declared on a shared base interface.
 */
function propsWithReferences(code: string, name: string): string | undefined {
  const declarations = localDeclarations(code);
  const exported = exportedPropsText(code, name);
  if (!exported) return undefined;
  const root = declarations.get(`${name}Props`);
  if (!root) return exported;

  const texts: string[] = [];
  const seen = new Set<string>();
  const visit = (declaration: Declaration) => {
    if (seen.has(declaration.name)) return;
    seen.add(declaration.name);
    texts.push(declaration.text);

    let references: string;
    if (declaration.kind === 'interface') {
      const nameIndex = declaration.text.indexOf(declaration.name);
      const braceIndex = declaration.text.indexOf('{', nameIndex + declaration.name.length);
      references = declaration.text.slice(nameIndex + declaration.name.length, braceIndex);
    } else {
      references = declaration.text.slice(declaration.text.indexOf('=') + 1);
    }
    for (const match of references.matchAll(IDENT)) {
      const target = declarations.get(match[0]);
      if (target && target.name !== declaration.name) visit(target);
    }
  };
  visit(root);
  return texts.join('\n');
}

/** Checks one component source for the `color`/`background` prop contract. */
export function checkColorProps(name: string, source: string): string[] {
  // Aliases inherit the target's props; structural components own no colour.
  if (COLOR_PROPS_EXEMPT.has(name) || isDeprecatedAlias(name, source)) return [];

  const { code } = splitCodeAndComments(source);
  const props = propsWithReferences(code, name);
  if (!props) return [`does not export ${name}Props`];

  const problems: string[] = [];
  if (!/\bcolor\s*\?:/.test(props)) {
    problems.push(`rule color: ${name}Props does not declare color?: string`);
  }
  if (!COLOR_PROPS_TEXT_ONLY.has(name) && !/\bbackground\s*\?:/.test(props)) {
    problems.push(`rule background: ${name}Props does not declare background?: string`);
  }
  return problems;
}

/** Checks the `color`/`background` contract of every public component in a source directory. */
export function readColorPropsContracts(srcDir: string): ColorPropsContract[] {
  return readComponentContracts(srcDir).map(({ name, file }) => {
    const source = readFileSync(path.join(srcDir, file), 'utf8');
    return {
      name,
      file,
      needsBackground:
        !isDeprecatedAlias(name, source) &&
        !COLOR_PROPS_EXEMPT.has(name) &&
        !COLOR_PROPS_TEXT_ONLY.has(name),
      problems: checkColorProps(name, source)
    };
  });
}
