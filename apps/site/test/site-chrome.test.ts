import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.join(__dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

/** WSa: the header and the docs tree are the library's own components, not hand-made chrome. */
describe('site chrome built from the library', () => {
  it('the header composes Navbar, Command and ThemeSwitcher', () => {
    const header = read('components/site-header.tsx');
    for (const component of ['Navbar', 'Command', 'ThemeSwitcher']) {
      expect(header).toMatch(new RegExp(`\\b${component}\\b`));
    }
    expect(header).toContain('linkComponent={Link}');
    expect(header).not.toContain('site-header__link');
    expect(header).not.toContain('<header');
  });

  it('the docs tree composes Sidebar with the same data as the pages', () => {
    const sidebar = read('components/docs-sidebar.tsx');
    expect(sidebar).toContain('Sidebar');
    expect(sidebar).toContain('linkComponent={Link}');
    expect(sidebar).toContain('docsNav');
    expect(sidebar).toContain('componentGroups');
    for (const prop of ['filter', 'activeHref', 'drawerBelow', 'sticky', 'persist', 'showCount']) {
      expect(sidebar).toContain(prop);
    }
    expect(sidebar).toContain("type: 'section'");
    expect(sidebar).not.toContain('<details');
  });

  it('the new stylesheet is imported and the old hand-made rules are gone', () => {
    expect(read('components/site-shell.tsx')).toContain('site-chrome.css');
    const chrome = read('app/site-chrome.css');
    for (const selector of ['.fkc-navbar__menu', '.fkc-sidebar__nav', '.site-header__tree']) {
      expect(chrome).toContain(selector);
    }
    const globals = read('app/globals.css');
    for (const orphan of [
      '.site-header__link',
      '.site-header__drawer',
      '.site-docs-collapse',
      '.site-docs-mobile',
      '.site-docs-nav-heading',
      '.site-docs-tree',
      '.site-docs-sidebar__filter'
    ]) {
      expect(globals).not.toContain(orphan);
    }
  });

  it('keeps every docs section, the catalog counts and the active href', () => {
    const docs = read('lib/docs.ts');
    for (const title of [
      'Getting started',
      'Guides',
      'Customize',
      'Layout',
      'Content',
      'Forms',
      'Components',
      'Helpers',
      'Reference'
    ]) {
      expect(docs).toContain(`title: '${title}'`);
    }
    const sidebar = read('components/docs-sidebar.tsx');
    expect(sidebar).toContain("active.startsWith('components/')");
    expect(sidebar).toContain('showCount: true');
    expect(sidebar).toContain('componentCount');
  });
});
