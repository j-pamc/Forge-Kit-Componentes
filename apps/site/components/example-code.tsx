'use client';

import { Tabs } from '@forgekc/react';
import { dataFor } from '@/lib/example-data';
import { CodeBlock } from './code-block';

/** Imports and directives say nothing about the structure being shown. */
const NOISE = /^\s*(import\s.+from\s.+;?|import\s['"].+['"];?|['"]use (client|server)['"];?)\s*$/;

function clean(code: string): string {
  return code
    .split('\n')
    .filter((line) => !NOISE.test(line))
    .join('\n')
    .replace(/^\s*\n+/, '')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd();
}

/** Splits a snippet into the data declared before the TSX and the TSX itself. */
function split(code: string): { data: string; tsx: string } {
  const lines = clean(code).split('\n');
  const start = lines.findIndex((line) => /^<[A-Za-z]/.test(line));
  if (start <= 0) return { data: '', tsx: lines.join('\n') };
  return { data: lines.slice(0, start).join('\n').trim(), tsx: lines.slice(start).join('\n') };
}

/**
 * A snippet in two tabs: TSX (the components and how they are used), and the data they consume (constants
 * declared in the snippet, plus the sample data a hand-written snippet refers to). No imports.
 */
export function ExampleCode({ component, code }: { component: string; code: string }) {
  const { data: declared, tsx } = split(code);
  const referenced = dataFor(component, tsx)
    .map((datum) => clean(datum.code))
    .join('\n\n');
  const data = [declared, referenced].filter(Boolean).join('\n\n');
  if (!data) return <CodeBlock code={tsx} lang="tsx" />;
  return (
    <Tabs
      label={`${component} example`}
      defaultValue="component"
      items={[
        { id: 'component', label: 'TSX', content: <CodeBlock code={tsx} lang="tsx" /> },
        { id: 'data', label: 'Data', content: <CodeBlock code={data} lang="tsx" /> }
      ]}
    />
  );
}
