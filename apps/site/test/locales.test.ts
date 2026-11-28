import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  basePath,
  isLocale,
  languageAlternates,
  localePath,
  localizedLocales,
  locales,
  stripLocale,
  texts
} from '../lib/locales';
import {
  componentAliases,
  componentCount,
  componentGroups,
  componentModes,
  componentNames,
  guideAliases,
  pageNames,
  retiredComponents
} from '../lib/catalog';

const root = path.join(__dirname, '..', '..', '..');

/** The API keeps at most 12 examples, so a documented story can exist beyond that cap. */
const storySources = readdirSync(path.join(root, 'packages/react/src'))
  .filter((name) => name.endsWith('.stories.tsx'))
  .map((name) => readFileSync(path.join(root, 'packages/react/src', name), 'utf8'));

function hasStory(component: string, name: string): boolean {
  const story = new RegExp(`export const ${name}\\s*:\\s*Story`);
  const owner = new RegExp(`component\\s*:\\s*${component}\\b`);
  return storySources.some((source) => owner.test(source) && story.test(source));
}

describe('T1.12 — site locales', () => {
  it('ships English at the root and Portuguese (Angola) under a prefix', () => {
    expect(locales).toEqual(['en', 'pt-AO']);
    expect(localizedLocales).toEqual(['pt-AO']);
    expect(basePath('en')).toBe('');
    expect(basePath('pt-AO')).toBe('/pt-AO');
  });

  it('validates locale codes', () => {
    expect(isLocale('pt-AO')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale('pt-BR')).toBe(false);
    expect(isLocale('docs')).toBe(false);
  });

  it('strips only a known locale prefix', () => {
    expect(stripLocale('/pt-AO/docs')).toBe('/docs');
    expect(stripLocale('/pt-AO')).toBe('/');
    expect(stripLocale('/docs')).toBe('/docs');
    expect(stripLocale('/fr/docs')).toBe('/fr/docs');
    expect(stripLocale('/french')).toBe('/french');
  });

  it('keeps the current page when switching locale', () => {
    expect(localePath('pt-AO', '/docs')).toBe('/pt-AO/docs');
    expect(localePath('en', '/pt-AO/docs')).toBe('/docs');
    expect(localePath('pt-AO', '/')).toBe('/pt-AO');
    expect(localePath('en', '/pt-AO')).toBe('/');
  });

  it('publishes hreflang alternates for every locale', () => {
    expect(languageAlternates()).toEqual({ en: '/', 'pt-AO': '/pt-AO' });
    expect(languageAlternates('/docs')).toEqual({ en: '/docs', 'pt-AO': '/pt-AO/docs' });
  });

  it('has every visible string for every locale', () => {
    for (const locale of locales) {
      const t = texts[locale];
      expect(t.skip, locale).toBeTruthy();
      expect(t.nav.home, locale).toBeTruthy();
      expect(t.nav.docs, locale).toBeTruthy();
      expect(t.nav.components, locale).toBeTruthy();
      expect(t.theme.light, locale).toBeTruthy();
      expect(t.theme.dark, locale).toBeTruthy();
      expect(t.status.react, locale).toBeTruthy();
      expect(t.landing.title, locale).toBeTruthy();
      expect(t.landing.strip.items, locale).toHaveLength(3);
      expect(t.landing.quickstart.steps, locale).toHaveLength(3);
      expect(t.landing.features, locale).toHaveLength(6);
      expect(t.landing.frameworks, locale).toHaveLength(3);
      expect(t.landing.quality, locale).toHaveLength(4);
      expect(t.docs.startSteps, locale).toHaveLength(3);
      expect(t.docs.foundations, locale).toHaveLength(6);
      expect(t.docs.guides, locale).toHaveLength(5);
      expect(t.docs.architecture, locale).toHaveLength(3);
      expect(t.docs.cliCode, locale).toBeTruthy();
    }
  });

  it('documents every surviving component and retires the rest explicitly', () => {
    expect(componentGroups).toHaveLength(10);
    // every public component of the generated API is catalogued, plus the Toast function that has no component of its own
    const api = JSON.parse(readFileSync(path.join(__dirname, '..', 'lib', 'api.generated.json'), 'utf8')) as Record<string, unknown>;
    const names = componentGroups.flatMap((group) => group.items);
    const retired = new Set(retiredComponents);

    // The surviving component is the only page: no merged wrapper or part is listed.
    expect(names.filter((name) => retired.has(name))).toEqual([]);
    expect(names.filter((name) => !(name in api))).toEqual(['Toast']);
    // Deprecated wrappers and parts are allowed to be absent from the catalogue.
    expect(Object.keys(api).filter((name) => !names.includes(name) && !retired.has(name))).toEqual([]);
    expect(componentCount).toBe(names.length);
    expect(componentCount + retired.size).toBe(Object.keys(api).length + 1);
    expect(new Set(names).size).toBe(names.length);
    expect(componentNames).toEqual(names);
    expect(names).toEqual(
      expect.arrayContaining(['Button', 'DataTable', 'AppShell', 'Select', 'Dialog', 'Flow'])
    );
  });

  it('points every merged wrapper at a mode that exists on its surviving page', () => {
    for (const [from, target] of Object.entries(componentAliases)) {
      // A redirect straight to the surviving page needs no section hash.
      if (!target.section) continue;
      const modes = componentModes[target.name] ?? [];
      expect(modes.some((mode) => mode.id === target.section), `${from} -> ${target.name}#${target.section}`).toBe(true);
    }
  });

  it('folds CheckboxGroup, RadioGroup, Menu and Icon into one page each', () => {
    expect(componentAliases.CheckboxGroup).toEqual({ name: 'Checkbox', section: 'group' });
    expect(componentAliases.RadioGroup).toEqual({ name: 'Radio', section: '' });
    expect(componentAliases.Menu).toEqual({ name: 'DropdownMenu', section: '' });
    expect(guideAliases.Icon).toEqual({ page: 'icons', section: '' });
    for (const name of ['CheckboxGroup', 'RadioGroup', 'Menu', 'Icon']) {
      expect(pageNames).not.toContain(name);
      expect(retiredComponents).toContain(name);
    }
    expect(pageNames).toContain('DropdownMenu');
    expect((componentModes.Checkbox ?? []).some((mode) => mode.id === 'group')).toBe(true);
    expect((componentModes.Radio ?? []).some((mode) => mode.id === 'single')).toBe(true);
  });

  it('folds ImageIcon and Logo into one Image page', () => {
    expect(componentAliases.ImageIcon).toEqual({ name: 'Image', section: 'icon' });
    expect(componentAliases.Logo).toEqual({ name: 'Image', section: 'logo' });
    for (const name of ['ImageIcon', 'Logo']) {
      expect(pageNames).not.toContain(name);
      expect(retiredComponents).toContain(name);
    }
    expect(pageNames).toContain('Image');
    expect((componentModes.Image ?? []).some((mode) => mode.id === 'icon')).toBe(true);
    expect((componentModes.Image ?? []).some((mode) => mode.id === 'logo')).toBe(true);
  });

  it('has a generated story example for every mode that names one', () => {
    const api = JSON.parse(readFileSync(path.join(__dirname, '..', 'lib', 'api.generated.json'), 'utf8')) as Record<
      string,
      { examples?: Array<{ name: string }> }
    >;
    for (const [component, modes] of Object.entries(componentModes)) {
      for (const mode of modes) {
        if (!mode.example) continue;
        const generated = api[component]?.examples?.some(
          (example) => example.name === mode.example
        );
        expect(
          generated || hasStory(component, mode.example),
          `${component} ${mode.id} needs story ${mode.example}`
        ).toBe(true);
      }
    }
  });
});
