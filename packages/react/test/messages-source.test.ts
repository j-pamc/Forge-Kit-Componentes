import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const src = path.join(__dirname, '..', 'src');
const files = readdirSync(src).filter((f) => f.endsWith('.tsx') && !f.includes('.stories.'));

/** T3.5: English defaults live in the @forgekc/core registry, never as literals inside a component. */
describe('component default texts come from @forgekc/core', () => {
  it('no component keeps a literal DEFAULT_TEXTS object or a TODO T3.5', () => {
    const offenders: string[] = [];
    for (const file of files) {
      const code = readFileSync(path.join(src, file), 'utf8');
      if (/const DEFAULT_(TEXTS|STATUS|LABELS)[^=]*=\s*\{\s*\n?\s*['"a-zA-Z]+\s*:\s*['"]/.test(code)) offenders.push(`${file}: literal defaults`);
      if (code.includes('TODO T3.5')) offenders.push(`${file}: TODO T3.5`);
    }
    expect(offenders).toEqual([]);
  });

  it('every text key a component reads from context exists in the registry', async () => {
    const { defaultMessages } = await import('@forgekc/core');
    const missing: string[] = [];
    for (const file of files) {
      const code = readFileSync(path.join(src, file), 'utf8');
      for (const match of code.matchAll(/ctxTexts\?\.\[\s*'([a-zA-Z]+\.[a-zA-Z.]+)'\s*\]/g)) {
        if (!(match[1]! in defaultMessages)) missing.push(`${file}: ${match[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
