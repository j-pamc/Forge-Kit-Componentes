/**
 * Extracts documentation examples from Storybook stories: a story whose `args` (merged over the meta
 * `args`) are plain literals becomes an example { name, args }. Stories that need functions, JSX or
 * variables are skipped, so every example can be rendered and printed as code without guessing.
 */
const NL = String.fromCharCode(10);
const BACKSLASH = String.fromCharCode(92);

function balanced(text, openIndex) {
  const open = text[openIndex];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let quote = '';
  for (let i = openIndex; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === BACKSLASH) i += 1;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === open) depth += 1;
    else if (c === close) {
      depth -= 1;
      if (depth === 0) return text.slice(openIndex, i + 1);
    }
  }
  return null;
}

/** Evaluates a literal object only if it contains nothing but data. */
function literal(source) {
  const noStrings = source
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""');
  if (/[`<>]|=>|[A-Za-z_$][A-Za-z0-9_$]*\s*\(|\bnew\b|\.\.\./.test(noStrings)) return undefined;
  // every bare identifier must be a key, true, false or null
  const withoutKeys = noStrings.replace(/[A-Za-z_$][A-Za-z0-9_$]*\s*:/g, '');
  if (/[A-Za-z_$][A-Za-z0-9_$]*/.test(withoutKeys.replace(/\b(true|false|null)\b/g, ''))) return undefined;
  try {
    return new Function('return (' + source + ');')();
  } catch {
    return undefined;
  }
}

function argsOf(block) {
  const at = block.search(/\bargs\s*:\s*\{/);
  if (at < 0) return {};
  const open = block.indexOf('{', at);
  const text = balanced(block, open);
  return text ? literal(text) : undefined;
}

export function examplesFromStories(source, component) {
  const text = source.split(String.fromCharCode(13) + NL).join(NL);
  if (!new RegExp('component\\s*:\\s*' + component + '\\b').test(text)) return null;
  const metaStart = text.indexOf('const meta = {');
  const metaBlock = metaStart >= 0 ? balanced(text, text.indexOf('{', metaStart)) : null;
  const metaArgs = metaBlock ? argsOf(metaBlock.slice(1, -1)) : {};
  if (metaArgs === undefined) return []; // shared args use variables or functions: nothing can be shown honestly
  const examples = [];
  for (const m of text.matchAll(/export const ([A-Za-z0-9_]+)\s*:\s*Story\s*=\s*\{/g)) {
    const open = m.index + m[0].length - 1;
    const body = balanced(text, open);
    if (!body) continue;
    const args = argsOf(body.slice(1, -1));
    if (args === undefined) continue;
    if (/\brender\s*[:(]/.test(body)) continue;
    examples.push({ name: m[1], args: { ...metaArgs, ...args } });
  }
  return examples;
}
