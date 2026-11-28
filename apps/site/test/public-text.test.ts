import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import api from '../lib/api.generated.json';

/**
 * The site speaks to the people who use the library. It never points them at the repository's working documents (numbered docs,
 * decision records, specs, the audit) or at task ids: those are for the maintainers.
 */
const FORBIDDEN = /\bdocs\/(?:\d|adr|audit)|\bspec\/|\bADR-\d|\badr\/|\.changeset|\bT\d+\.\d+\b|AUDITORIA/;

const root = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');

/** Lines of a source file that are rendered text, not code comments. */
const rendered = (file: string) =>
  read(file)
    .split('\n')
    .map((text, index) => ({ text, line: index + 1 }))
    .filter(({ text }) => !/^\s*(\/\/|\/\*|\*)/.test(text));

const offenders = (file: string) =>
  rendered(file)
    .filter(({ text }) => FORBIDDEN.test(text))
    .map(({ text, line }) => `${file}:${line}: ${text.trim().slice(0, 110)}`);

describe('the site never points readers at internal documents', () => {
  it('the generated API text (purpose, behaviour, accessibility, prop descriptions)', () => {
    const found: string[] = [];
    const components = (api as unknown as { components?: Record<string, any> }).components ?? (api as Record<string, any>);
    for (const [name, component] of Object.entries(components)) {
      const lines: string[] = [
        component.spec?.purpose ?? '',
        ...(component.spec?.behavior ?? []),
        ...(component.spec?.a11y ?? []),
        ...(component.props ?? []).map((prop: { description?: string }) => prop.description ?? '')
      ];
      for (const line of lines) if (FORBIDDEN.test(line)) found.push(`${name}: ${line.slice(0, 110)}`);
    }
    expect(found).toEqual([]);
  });

  it('the documentation pages and the site copy', () => {
    const files = [
      ...readdirSync(path.join(root, 'lib', 'docs-pages')).map((name) => `lib/docs-pages/${name}`),
      'lib/docs.ts',
      'lib/locales.ts',
      'lib/component-docs.ts'
    ];
    expect(files.flatMap(offenders)).toEqual([]);
  });

  it('the components of the site', () => {
    const files = readdirSync(path.join(root, 'components'), { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `components/${entry.name}`);
    expect(files.flatMap(offenders)).toEqual([]);
  });
});
