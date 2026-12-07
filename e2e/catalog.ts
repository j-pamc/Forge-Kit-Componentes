import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = <T>(file: string): T => JSON.parse(readFileSync(path.join(root, file), 'utf8')) as T;

export const api = read<Record<string, { examples: unknown[]; matrix?: unknown[] }>>('apps/site/lib/api.generated.json');

const families = read<{ componentAliases: Array<{ from: string }>; guideAliases: Array<{ from: string }> }>('apps/site/lib/families.json');

/** Names whose page redirects: merged into another component or documented in a guide. */
const aliases = new Set([...families.componentAliases, ...families.guideAliases].map((entry) => entry.from));

export const slug = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** Every component with its own page on the site. */
export const pages = Object.keys(api).filter((name) => !aliases.has(name));

/** The pages that render generated examples. */
export const withExamples = pages.filter((name) => api[name]!.examples.length > 0 || (api[name]!.matrix?.length ?? 0) > 0);
