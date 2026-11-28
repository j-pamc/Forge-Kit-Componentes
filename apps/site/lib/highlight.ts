/**
 * A small, dependency-free syntax highlighter for the code samples on the site.
 *
 * The tokenizer only has to be useful for the snippets we render: TSX, CSS and shell commands. It is
 * lossless — concatenating every token text gives back the original source exactly — so the code block can
 * render spans without changing what the visitor copies.
 */

export type Token = {
  type:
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
  text: string;
};

export type Language = 'tsx' | 'css' | 'bash';

const TSX_KEYWORDS = new Set([
  'import',
  'from',
  'export',
  'const',
  'let',
  'function',
  'return',
  'if',
  'else',
  'true',
  'false',
  'null',
  'undefined',
  'await',
  'async',
  'new',
  'type',
  'interface'
]);

const BASH_COMMANDS = new Set(['pnpm', 'npm', 'npx', 'yarn', 'git', 'node']);

const TSX_PUNCTUATION = '{}()[]<>/=.,;:';
const CSS_STRUCTURAL = '{};';

function push(tokens: Token[], type: Token['type'], text: string): void {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (type === 'plain' && last?.type === 'plain') {
    last.text += text;
    return;
  }
  tokens.push({ type, text });
}

/** Push `text` as `type`, but keep trailing whitespace as plain text. */
function pushTrimmed(tokens: Token[], type: Token['type'], text: string): void {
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

/** Reads a quoted string, including the closing quote when present; escaped quotes do not close it. */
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

function highlightTsx(code: string): Token[] {
  const tokens: Token[] = [];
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

    if (/[A-Za-z_$]/.test(c)) {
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

function highlightCss(code: string): Token[] {
  const tokens: Token[] = [];
  let mode: 'selector' | 'prop' | 'value' = 'selector';
  let depth = 0;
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
        depth += 1;
        mode = 'prop';
        i += 1;
        continue;
      }
      if (c === '}') {
        push(tokens, 'punct', '}');
        depth = Math.max(0, depth - 1);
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
        depth = Math.max(0, depth - 1);
        mode = 'selector';
        i += 1;
        continue;
      }
      if (c === '{') {
        push(tokens, 'punct', '{');
        depth += 1;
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
      depth = Math.max(0, depth - 1);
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
      depth += 1;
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

function highlightBash(code: string): Token[] {
  const tokens: Token[] = [];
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

export function highlight(code: string, lang: Language): Token[] {
  if (lang === 'css') return highlightCss(code);
  if (lang === 'bash') return highlightBash(code);
  return highlightTsx(code);
}

/** Picks the language for a code block that does not declare one. */
export function guessLang(code: string): Language {
  const firstLine = code
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) ?? '';

  if (/^(pnpm|npm|npx|yarn|git|node)\b/.test(firstLine) || firstLine.startsWith('#')) return 'bash';

  const looksLikeCss =
    /\{[\s\S]*?[A-Za-z-][\w-]*\s*:\s*[^;{}]+;/.test(code) &&
    !code.includes('<') &&
    !/\bimport\b/.test(code);

  return looksLikeCss ? 'css' : 'tsx';
}
