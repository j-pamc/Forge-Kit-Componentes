import { readFileSync } from 'node:fs';
import path from 'node:path';

export interface ComponentContract {
  name: string;
  tier: string;
  /** Set when the component may change in any release. */
  stability?: 'experimental';
  parts: string[];
  variants: string[];
  tones?: string[];
  sizes: string[];
  states: string[];
  dataAttributes: string[];
  tokens: string[];
  texts: string[];
  specSources: string[];
  spec: string;
}

/** Reads the committed component contract at build time (monorepo only). */
export function readContract(name: string): ComponentContract | null {
  try {
    const file = path.join(
      process.cwd(),
      '..',
      '..',
      'packages',
      'react',
      'src',
      name,
      'component.json'
    );
    return JSON.parse(readFileSync(file, 'utf8')) as ComponentContract;
  } catch {
    return null;
  }
}
