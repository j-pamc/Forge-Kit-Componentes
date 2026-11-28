/**
 * A small, dependency-free syntax highlighter for the Code block variant.
 *
 * It is deliberately lossless: concatenating every token text gives back the source exactly.
 * The tokenizer only runs in block mode; inline `<Code>` never pays for it.
 */

export type CodeTokenType =
  | 'plain'
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'tag'
  | 'attr'
  | 'punct'
  | 'fn'
  | 'prop'
  | 'command'
  | 'flag';

export interface CodeToken {
  type: CodeTokenType;
  text: string;
}

export type CodeLanguage = 'tsx' | 'ts' | 'js' | 'jsx' | 'css' | 'html' | 'json' | 'bash';

const LANGUAGE_ALIASES: Record<string, CodeLanguage> = {
  tsx: 'tsx',
  ts: 'ts',
  typescript: 'ts',
  js: 'js',
  javascript: 'js',
  jsx: 'jsx',
  css: 'css',
  html: 'html',
  htm: 'html',
  json: 'json',
  bash: 'bash',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash'
};

/** Maps a consumer language name to a tokenizer and display label. Unknown languages stay plain. */
export function normalizeLanguage(language: string | undefined): CodeLanguage | undefined {
  if (!language) return undefined;
  return LANGUAGE_ALIASES[language.toLowerCase()];
}

export const LANGUAGE_LABELS: Record<CodeLanguage, string> = {
  tsx: 'TSX',
  ts: 'TS',
  js: 'JS',
  jsx: 'JSX',
  css: 'CSS',
  html: 'HTML',
  json: 'JSON',
  bash: 'Shell'
};

const TSX_KEYWORDS = new Set([
  'import',
  'from',
  'export',
  'default',
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'switch',
  'case',
  'break',
  'continue',
  'class',
  'extends',
  'implements',
  'interface',
  'type',
  'enum',
  'true',
  'false',
  'null',
  'undefined',
  'await',
  'async',
  'new',
  'throw',
  'try',
  'catch',
  'finally',
  'typeof',
  'instanceof',
  'in',
  'of',
  'as',
  'satisfies'
]);

const BASH_COMMANDS = new Set([
  'pnpm',
  'npm',
  'npx',
  'yarn',
  'bun',
  'git',
  'node',
  'deno',
  'cd',
  'ls',
  'cat',
  'mkdir',
  'rm',
  'cp',
  'mv',
  'echo',
  'curl'
]);

const TSX_PUNCTUATION = '{}()[]<>/=.,;:?+-*&|!';
const CSS_STRUCTURAL = '{};';

function push(tokens: CodeToken[], type: CodeTokenType, text: string): void {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (type === 'plain' && last?.type === 'plain') {
    last.text += text;
    return;
  }
  tokens.push({ type, text });
}

/** Pushes `text` as `type`, but keeps trailing whitespace as plain text. */
function pushTrimmed(tokens: CodeToken[], type: CodeTokenType, text: string): void {
  const trimmed = text.replace(/\s+$/, '');
  if (trimmed) push(tokens, type, trimmed);
  const trailing = text.slice(trimmed.length);
  if (trailing) push(tokens, 'plain', trailing);
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isSpace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n';
}

function isNameStart(ch: string): boolean {
  return /[A-Za-z_$]/.test(ch);
}

/** Reads a quoted string; escaped quotes do not close it. */
function readString(code: string, start: number): string {
  const quote = code.charAt(start);
  let i = start + 1;
  while (i < code.length) {
    const ch = code.charAt(i);
    if (ch === '\\') {
      i += 2;
      continue;
    }
    i += 1;
    if (ch === quote) break;
  }
  return code.slice(start, i);
}

function readLineComment(code: string, start: number): string {
  const end = code.indexOf('\n', start);
  return end === -1 ? code.slice(start) : code.slice(start, end);
}

function readBlockComment(code: string, start: number): string {
  const end = code.indexOf('*/', start + 2);
  return end === -1 ? code.slice(start) : code.slice(start, end + 2);
}

function highlightTsx(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  /** One entry per open JSX tag; `exprDepth` counts `{}` expressions inside that tag. */
  const tags: Array<{ exprDepth: number }> = [];
  let i = 0;

  while (i < code.length) {
    const c = code.charAt(i);
    const next = code.charAt(i + 1);
    const rest = code.slice(i);

    if (c === '/' && next === '/') {
      const text = readLineComment(code, i);
      push(tokens, 'comment', text);
      i += text.length;
      continue;
    }

    if (c === '/' && next === '*') {
      const text = readBlockComment(code, i);
      push(tokens, 'comment', text);
      i += text.length;
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      const text = readString(code, i);
      push(tokens, 'string', text);
      i += text.length;
      continue;
    }

    // A tag name follows `<` or `</`. Fragments (`<>`, `</>`) have no name and stay punctuation.
    if (c === '<') {
      const match = /^<\/?([A-Za-z_$][\w$.:-]*)/.exec(rest);
      const name = match?.[1];
      if (match && name) {
        push(tokens, 'punct', '<');
        if (match[0].charAt(1) === '/') push(tokens, 'punct', '/');
        push(tokens, 'tag', name);
        i += match[0].length;
        tags.push({ exprDepth: 0 });
        continue;
      }
    }

    const currentTag = tags[tags.length - 1];
    if (currentTag) {
      if (c === '{') {
        push(tokens, 'punct', '{');
        currentTag.exprDepth += 1;
        i += 1;
        continue;
      }
      if (c === '}' && currentTag.exprDepth > 0) {
        push(tokens, 'punct', '}');
        currentTag.exprDepth -= 1;
        i += 1;
        continue;
      }
      if (c === '>' && currentTag.exprDepth === 0) {
        push(tokens, 'punct', '>');
        tags.pop();
        i += 1;
        continue;
      }
    }

    if (isDigit(c) || (c === '.' && isDigit(next))) {
      const match = /^(?:0[xX][\da-fA-F]+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)/.exec(rest);
      if (match) {
        push(tokens, 'number', match[0]);
        i += match[0].length;
        continue;
      }
    }

    if (isNameStart(c)) {
      // Inside an open tag, attribute names may contain dashes (`data-testid`, `aria-label`).
      if (currentTag?.exprDepth === 0) {
        const attrMatch = /^[A-Za-z_$][\w$.:-]*/.exec(rest);
        const attr = attrMatch?.[0];
        if (attr && /^\s*=(?![=>])/.test(code.slice(i + attr.length))) {
          push(tokens, 'attr', attr);
          i += attr.length;
          continue;
        }
      }

      const match = /^[A-Za-z_$][\w$]*/.exec(rest);
      const word = match?.[0] ?? c;
      i += word.length;

      if (TSX_KEYWORDS.has(word)) {
        push(tokens, 'keyword', word);
      } else if (/^\s*\(/.test(code.slice(i))) {
        push(tokens, 'fn', word);
      } else {
        push(tokens, 'plain', word);
      }
      continue;
    }

    if (TSX_PUNCTUATION.includes(c)) {
      push(tokens, 'punct', c);
      i += 1;
      continue;
    }

    push(tokens, 'plain', c);
    i += 1;
  }

  return tokens;
}

function highlightCss(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let mode: 'selector' | 'prop' | 'value' = 'selector';
  let i = 0;

  while (i < code.length) {
    const c = code.charAt(i);
    const next = code.charAt(i + 1);
    const rest = code.slice(i);

    if (c === '/' && next === '*') {
      const text = readBlockComment(code, i);
      push(tokens, 'comment', text);
      i += text.length;
      continue;
    }

    if (c === '"' || c === "'") {
      const text = readString(code, i);
      push(tokens, 'string', text);
      i += text.length;
      continue;
    }

    if (mode === 'selector') {
      if (c === '{') {
        push(tokens, 'punct', '{');
        mode = 'prop';
        i += 1;
        continue;
      }
      if (c === '}') {
        push(tokens, 'punct', '}');
        i += 1;
        continue;
      }
      if (c === ';') {
        push(tokens, 'punct', ';');
        i += 1;
        continue;
      }
      if (isSpace(c)) {
        push(tokens, 'plain', c);
        i += 1;
        continue;
      }

      let j = i;
      while (j < code.length) {
        const ch = code.charAt(j);
        if (CSS_STRUCTURAL.includes(ch)) break;
        if (ch === '/' && code.charAt(j + 1) === '*') break;
        if (ch === '"' || ch === "'") break;
        j += 1;
      }
      if (j > i) {
        pushTrimmed(tokens, 'tag', code.slice(i, j));
        i = j;
        continue;
      }

      push(tokens, 'plain', c);
      i += 1;
      continue;
    }

    if (isSpace(c)) {
      push(tokens, 'plain', c);
      i += 1;
      continue;
    }

    if (mode === 'prop') {
      if (c === '}') {
        push(tokens, 'punct', '}');
        mode = 'selector';
        i += 1;
        continue;
      }
      if (c === '{') {
        push(tokens, 'punct', '{');
        i += 1;
        continue;
      }
      if (c === ':') {
        push(tokens, 'punct', ':');
        mode = 'value';
        i += 1;
        continue;
      }
      if (c === ';') {
        push(tokens, 'punct', ';');
        i += 1;
        continue;
      }

      let j = i;
      while (j < code.length) {
        const ch = code.charAt(j);
        if (':{};'.includes(ch)) break;
        if (ch === '/' && code.charAt(j + 1) === '*') break;
        if (ch === '"' || ch === "'") break;
        j += 1;
      }
      if (j > i) {
        const text = code.slice(i, j);
        // Text directly before `{` is a nested selector, not a declaration.
        pushTrimmed(tokens, code.charAt(j) === '{' ? 'tag' : 'prop', text);
        i = j;
        continue;
      }

      push(tokens, 'plain', c);
      i += 1;
      continue;
    }

    // Value mode.
    if (c === '}') {
      push(tokens, 'punct', '}');
      mode = 'selector';
      i += 1;
      continue;
    }
    if (c === ';') {
      push(tokens, 'punct', ';');
      mode = 'prop';
      i += 1;
      continue;
    }
    if (c === '{') {
      push(tokens, 'punct', '{');
      mode = 'prop';
      i += 1;
      continue;
    }

    // `var(--name)` references the custom property by its name.
    if (c === '-' && next === '-') {
      const match = /^--[A-Za-z0-9_-]+/.exec(rest);
      if (match) {
        push(tokens, 'attr', match[0]);
        i += match[0].length;
        continue;
      }
    }

    if (
      isDigit(c) ||
      (c === '.' && isDigit(next)) ||
      ((c === '+' || c === '-') && (isDigit(next) || (next === '.' && isDigit(code.charAt(i + 2)))))
    ) {
      const match = /^[+-]?(?:\d*\.?\d+)(?:%|[A-Za-z]+)?/.exec(rest);
      if (match) {
        push(tokens, 'number', match[0]);
        i += match[0].length;
        continue;
      }
    }

    push(tokens, 'plain', c);
    i += 1;
  }

  return tokens;
}

function highlightHtml(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let inTag = false;
  let firstTagName = false;
  let i = 0;

  while (i < code.length) {
    const c = code.charAt(i);
    const next = code.charAt(i + 1);
    const rest = code.slice(i);

    if (!inTag) {
      if (rest.startsWith('<!--')) {
        const end = code.indexOf('-->', i + 4);
        const text = end === -1 ? code.slice(i) : code.slice(i, end + 3);
        push(tokens, 'comment', text);
        i += text.length;
        continue;
      }

      if (c === '<' && (isNameStart(next) || next === '/' || next === '!')) {
        inTag = true;
        firstTagName = true;
        push(tokens, 'punct', '<');
        i += 1;
        continue;
      }

      push(tokens, 'plain', c);
      i += 1;
      continue;
    }

    if (c === '>') {
      push(tokens, 'punct', '>');
      inTag = false;
      i += 1;
      continue;
    }

    if (c === '/' && next === '>') {
      push(tokens, 'punct', '/');
      i += 1;
      continue;
    }

    if (c === '"' || c === "'") {
      const text = readString(code, i);
      push(tokens, 'string', text);
      i += text.length;
      continue;
    }

    if (isSpace(c)) {
      push(tokens, 'plain', c);
      i += 1;
      continue;
    }

    if (c === '=') {
      push(tokens, 'punct', c);
      i += 1;
      continue;
    }

    if (c === '/' || c === '!') {
      push(tokens, 'punct', c);
      i += 1;
      continue;
    }

    if (isNameStart(c)) {
      const match = /^[A-Za-z_$][\w$.:-]*/.exec(rest);
      const name = match?.[0] ?? c;
      push(tokens, firstTagName ? 'tag' : 'attr', name);
      firstTagName = false;
      i += name.length;
      continue;
    }

    push(tokens, 'punct', c);
    i += 1;
  }

  return tokens;
}

function highlightJson(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let i = 0;

  while (i < code.length) {
    const c = code.charAt(i);
    const next = code.charAt(i + 1);
    const rest = code.slice(i);

    if (c === '/' && next === '/') {
      const text = readLineComment(code, i);
      push(tokens, 'comment', text);
      i += text.length;
      continue;
    }

    if (c === '/' && next === '*') {
      const text = readBlockComment(code, i);
      push(tokens, 'comment', text);
      i += text.length;
      continue;
    }

    if (c === '"') {
      const text = readString(code, i);
      const after = code.slice(i + text.length);
      push(tokens, /^\s*:/.test(after) ? 'prop' : 'string', text);
      i += text.length;
      continue;
    }

    if (c === '-' || isDigit(c)) {
      const match = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest);
      if (match) {
        push(tokens, 'number', match[0]);
        i += match[0].length;
        continue;
      }
    }

    if (isNameStart(c)) {
      const match = /^[A-Za-z_$][\w$]*/.exec(rest);
      const word = match?.[0] ?? c;
      push(
        tokens,
        word === 'true' || word === 'false' || word === 'null' ? 'keyword' : 'plain',
        word
      );
      i += word.length;
      continue;
    }

    if ('{}[],:'.includes(c)) {
      push(tokens, 'punct', c);
      i += 1;
      continue;
    }

    push(tokens, 'plain', c);
    i += 1;
  }

  return tokens;
}

function highlightBash(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let lineStart = true;
  let i = 0;

  while (i < code.length) {
    const c = code.charAt(i);
    const rest = code.slice(i);

    if (c === '\n') {
      push(tokens, 'plain', '\n');
      i += 1;
      lineStart = true;
      continue;
    }

    if (c === '#') {
      const text = readLineComment(code, i);
      push(tokens, 'comment', text);
      i += text.length;
      lineStart = false;
      continue;
    }

    if (c === '"' || c === "'") {
      const text = readString(code, i);
      push(tokens, 'string', text);
      i += text.length;
      lineStart = false;
      continue;
    }

    if (lineStart) {
      if (c === ' ' || c === '\t' || c === '\r') {
        push(tokens, 'plain', c);
        i += 1;
        continue;
      }
      if (c === '$') {
        push(tokens, 'plain', '$');
        i += 1;
        continue;
      }
      if (c !== '-') {
        const match = /^[A-Za-z0-9_.-]+/.exec(rest);
        const word = match?.[0];
        if (word) {
          push(tokens, BASH_COMMANDS.has(word) ? 'command' : 'plain', word);
          i += word.length;
          lineStart = false;
          continue;
        }
      }
    }

    if (c === '-' && /^--?[A-Za-z0-9]/.test(rest)) {
      const match = /^--?[A-Za-z0-9][\w-]*/.exec(rest);
      if (match) {
        push(tokens, 'flag', match[0]);
        i += match[0].length;
        lineStart = false;
        continue;
      }
    }

    push(tokens, 'plain', c);
    i += 1;
    if (!isSpace(c)) lineStart = false;
  }

  return tokens;
}

export function tokenize(code: string, language: string | undefined): CodeToken[] {
  const normalized = normalizeLanguage(language);
  if (!normalized) return code ? [{ type: 'plain', text: code }] : [];
  if (normalized === 'css') return highlightCss(code);
  if (normalized === 'html') return highlightHtml(code);
  if (normalized === 'json') return highlightJson(code);
  if (normalized === 'bash') return highlightBash(code);
  return highlightTsx(code);
}

/**
 * Splits the token stream into visual lines while preserving token types. A multi-line
 * comment or string therefore keeps its colour on every line it spans.
 */
export function tokenizeLines(code: string, language: string | undefined): CodeToken[][] {
  const lines: CodeToken[][] = [[]];

  for (const token of tokenize(code, language)) {
    const parts = token.text.split('\n');
    parts.forEach((part, index) => {
      if (part) lines[lines.length - 1]!.push({ type: token.type, text: part });
      if (index < parts.length - 1) lines.push([]);
    });
  }

  return lines;
}
