'use client';

import { Code } from '@forgekc/react';

type CodeBlockLanguage = 'tsx' | 'css' | 'bash';

/** Only picks a tokenizer for the block variant; the library does the highlighting. */
function languageOf(code: string): CodeBlockLanguage {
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

/** The site's snippets, rendered by the library Code block (header + Copy included). */
export function CodeBlock({
  code,
  className,
  lang
}: {
  code: string;
  className?: string;
  lang?: CodeBlockLanguage;
}) {
  return (
    <Code
      block
      language={lang ?? languageOf(code)}
      copy
      wrap
      className={['site-code-block', className].filter(Boolean).join(' ')}
    >
      {code}
    </Code>
  );
}
