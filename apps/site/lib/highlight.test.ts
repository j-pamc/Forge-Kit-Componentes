import { describe, expect, it } from 'vitest';
import { guessLang, highlight, type Language, type Token } from './highlight';

const text = (tokens: Token[]): string => tokens.map((token) => token.text).join('');
const typesOf = (tokens: Token[], value: string): Token['type'][] =>
  tokens.filter((token) => token.text === value).map((token) => token.type);

const samples: Record<Language, string> = {
  tsx: [
    "import { Button } from '@forgekc/react';",
    '',
    '// render a labelled button',
    'export function Demo() {',
    '  const count = 42;',
    '  return <Button size="sm" onClick={() => count += 1}>Hi</Button>;',
    '}'
  ].join('\n'),
  css: [
    '/* card surface */',
    '.card {',
    '  color: var(--text);',
    '  padding: 1.5rem;',
    '  content: "x";',
    '}'
  ].join('\n'),
  bash: [
    '# install the package',
    'pnpm add @forgekc/react',
    'npm run dev -- --port 3200',
    'git commit -m "done"'
  ].join('\n')
};

describe('highlight', () => {
  it('is lossless for every language', () => {
    for (const lang of Object.keys(samples) as Language[]) {
      expect(text(highlight(samples[lang], lang))).toBe(samples[lang]);
    }
  });

  it('classifies tsx keywords, strings, numbers, comments and tags', () => {
    const tokens = highlight(samples.tsx, 'tsx');
    for (const word of ['import', 'from', 'export', 'function', 'const', 'return']) {
      expect(typesOf(tokens, word)).toContain('keyword');
    }
    expect(typesOf(tokens, "'@forgekc/react'")).toContain('string');
    expect(typesOf(tokens, '// render a labelled button')).toContain('comment');
    expect(typesOf(tokens, '42')).toContain('number');
    expect(typesOf(tokens, 'Button')).toContain('tag');
    expect(typesOf(tokens, 'size')).toContain('attr');
    expect(typesOf(tokens, '"sm"')).toContain('string');
  });

  it('classifies tsx funcs, punctuation and block comments', () => {
    const tokens = highlight('/* note */ foo(bar);', 'tsx');
    expect(typesOf(tokens, '/* note */')).toContain('comment');
    expect(typesOf(tokens, 'foo')).toContain('fn');
    for (const mark of ['(', ')', ';']) expect(typesOf(tokens, mark)).toContain('punct');
  });

  it('classifies css selectors, properties, values and comments', () => {
    const tokens = highlight(samples.css, 'css');
    expect(typesOf(tokens, '/* card surface */')).toContain('comment');
    expect(typesOf(tokens, '.card')).toContain('tag');
    for (const name of ['color', 'padding', 'content']) expect(typesOf(tokens, name)).toContain('prop');
    expect(typesOf(tokens, '--text')).toContain('attr');
    expect(typesOf(tokens, '1.5rem')).toContain('number');
    expect(typesOf(tokens, '"x"')).toContain('string');
  });

  it('classifies bash commands, flags, strings and comments', () => {
    const tokens = highlight(samples.bash, 'bash');
    expect(typesOf(tokens, '# install the package')).toContain('comment');
    for (const command of ['pnpm', 'npm', 'git']) expect(typesOf(tokens, command)).toContain('command');
    expect(typesOf(tokens, '--port')).toContain('flag');
    expect(typesOf(tokens, '-m')).toContain('flag');
    expect(typesOf(tokens, '"done"')).toContain('string');
  });
});

describe('guessLang', () => {
  it('detects shell blocks', () => {
    expect(guessLang('pnpm add @forgekc/react')).toBe('bash');
    expect(guessLang('# install\npnpm add @forgekc/react')).toBe('bash');
    expect(guessLang('  npm run dev')).toBe('bash');
  });

  it('detects css blocks', () => {
    expect(guessLang('.card {\n  color: red;\n}')).toBe('css');
    expect(guessLang(':root { --brand: #8a2be2; }')).toBe('css');
  });

  it('falls back to tsx', () => {
    expect(guessLang("import { Button } from '@forgekc/react';")).toBe('tsx');
    expect(guessLang('const view = <Button size="sm" />;')).toBe('tsx');
  });
});
