/**
 * Generates apps/site/lib/component-content.generated.json from spec/components/*.md.
 *
 * TASK-063: every component page gets a real overview, the testable behaviour rules and
 * the accessibility section from its spec, so the page explains the component instead of
 * only listing props. The generator is deterministic: run `pnpm content:site` after editing
 * a spec and commit the JSON.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IMPLEMENTATION_NOTES } from './component-content-notes.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const docsFile = path.join(root, 'apps/site/lib/component-docs.ts');
const docsText = readFileSync(docsFile, 'utf8');
const names = [...docsText.matchAll(/^  ([A-Z][A-Za-z0-9]*): \{/gm)].map((match) => match[1]);

const cleanBlock = (block) =>
  block
    .replace(/\r/g, '')
    .split('\n')
    .filter((line) => !/^\s*```/.test(line))
    .filter((line) => !/^\s*\|/.test(line))
    .filter((line) => !/^\s*(?:---+|###?\s)/.test(line))
    .join('\n')
    .trim();

const paragraphsOf = (markdown) => {
  const text = cleanBlock(markdown);
  const blocks = text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    const list = lines.every((line) => /^(?:[-*]|\d+\.)\s+/.test(line));
    if (list) {
      out.push(...lines.map((line) => line.replace(/^(?:[-*]|\d+\.)\s+/, '')));
    } else {
      out.push(lines.join(' '));
    }
  }
  return out;
};

const section = (markdown, heading) => {
  const match = new RegExp(`^##\\s+\\d+\\.\\s+${heading}[^\\n]*$`, 'm').exec(markdown);
  if (!match) return '';
  const start = match.index + match[0].length;
  const rest = markdown.slice(start);
  const next = /^##\s+\d+\./m.exec(rest);
  return next ? rest.slice(0, next.index) : rest;
};

const content = {};
for (const name of names) {
  const specName = name === 'Radio' ? 'RadioGroup' : name;
  const spec = path.join(root, 'spec/components', `${specName}.md`);
  if (!existsSync(spec)) {
    content[name] = { purpose: [], behaviour: [], a11y: [], words: 0, spec: null };
    continue;
  }
  const markdown = readFileSync(spec, 'utf8');
  const purpose = paragraphsOf(section(markdown, 'Purpose'));
  const behaviour = paragraphsOf(section(markdown, 'Behaviou?r'));
  const a11y = paragraphsOf(section(markdown, 'A11y'));
  const note = IMPLEMENTATION_NOTES[name];
  if (note) purpose.push(note);
  const words = [purpose, behaviour, a11y]
    .flat()
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  content[name] = { purpose, behaviour, a11y, words, spec: `spec/components/${specName}.md` };
}

const outDir = path.join(root, 'apps/site/lib');
mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'component-content.generated.json');
const serialized = JSON.stringify(content, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (!existsSync(out) || readFileSync(out, 'utf8') !== serialized) {
    console.error(`[content] ${path.relative(root, out)} is stale — run: pnpm content:site`);
    process.exit(1);
  }
  console.log(`[content] up to date — ${names.length} components`);
} else {
  writeFileSync(out, serialized);
  console.log(`[content] ${names.length} components -> ${path.relative(root, out)}`);
}
const low = Object.entries(content).filter(([, value]) => value.words < 150);
if (low.length) {
  console.error(`[content] under 150 words: ${low.map(([name, value]) => `${name} (${value.words})`).join(', ')}`);
  process.exitCode = 1;
}
