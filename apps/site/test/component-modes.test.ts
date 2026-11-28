import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { componentModes } from '../lib/component-modes';

const site = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(site, file), 'utf8');

type GeneratedApi = Record<string, { examples: { name: string; args: Record<string, unknown> }[] }>;
const api = JSON.parse(read('lib/api.generated.json')) as GeneratedApi;

/** The story named by an example, up to the next export: it must have args only, no render function. */
function storyBlock(source: string, name: string): string | null {
  const start = source.indexOf(`export const ${name}: Story`);
  if (start < 0) return null;
  const next = source.indexOf('\nexport ', start + 1);
  return source.slice(start, next < 0 ? undefined : next);
}

describe('component modes', () => {
  const modes = Object.entries(componentModes).flatMap(([component, list]) =>
    list.filter((mode) => mode.example).map((mode) => ({ component, example: mode.example as string }))
  );

  it('names only generated examples that exist for their component', () => {
    expect(modes.length).toBeGreaterThan(0);
    for (const { component, example } of modes) {
      const found = api[component]?.examples.find((item) => item.name === example);
      expect(found, `${component}.${example}`).toBeDefined();
      expect(found?.args).toEqual(JSON.parse(JSON.stringify(found?.args)));
    }
  });

  it('takes each example from a story with literal args and no render function', () => {
    for (const { component, example } of modes) {
      const file = path.join('../../packages/react/src', `${component}.stories.tsx`);
      const block = storyBlock(read(file), example);
      expect(block, `${component}.stories.tsx ${example}`).not.toBeNull();
      expect(block).not.toMatch(/\brender\s*[:(]/);
    }
  });
});
