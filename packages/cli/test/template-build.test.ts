import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { transformSync } from 'esbuild';
import { describe, expect, it } from 'vitest';
import data from '../data/templates.json';
import { buildTemplate, englishOnly, type TemplateOptions } from '../src/template-build';

const { catalog, projects, sources, versions } = data;
const ids = catalog.map((screen) => screen.id);
const build = (options: Partial<TemplateOptions>) =>
  buildTemplate({ screens: ids, framework: 'next', i18n: false, project: true, ...options }, sources, catalog, versions, projects);

describe('templates', () => {
  it('offers the ready-made screens', () => {
    expect(ids).toEqual(['agenda', 'crud-list', 'dashboard', 'error', 'file-manager', 'forgot-password', 'inbox', 'kanban', 'login', 'maintenance', 'profile', 'record-detail', 'register', 'settings', 'wizard']);
  });

  it('is up to date with the files in templates/', () => {
    expect(() => execFileSync('node', ['scripts/gen-templates.mjs', '--check'], { cwd: path.join(__dirname, '..', '..', '..'), stdio: 'pipe' })).not.toThrow();
  });

  it('builds a Next project with one route per screen', () => {
    const files = build({});
    for (const id of ids) {
      expect(files[`app/${id}/page.tsx`], id).toContain(`/screens/${id}/Screen`);
      expect(files[`src/screens/${id}/Screen.tsx`], id).toBeTruthy();
    }
    expect(Object.keys(files)).toEqual(expect.arrayContaining(['package.json', 'app/layout.tsx', 'src/providers.tsx', 'README.md']));
    expect(files['src/i18n.ts']).toContain('texts.en');
    expect(files['src/i18n.tsx']).toBeUndefined();
  });

  it('builds a Vite project with a hash route per screen', () => {
    const files = build({ framework: 'vite' });
    expect(files['index.html']).toContain('/src/main.tsx');
    for (const id of ids) expect(files['src/App.tsx'], id).toContain(`'/${id}'`);
    expect(files['app/layout.tsx']).toBeUndefined();
  });

  it('every generated TS/TSX file parses for Next, Vite and i18n', () => {
    const variants = [build({}), build({ framework: 'vite' }), build({ i18n: true })];
    const problems: string[] = [];
    for (const files of variants) {
      for (const [name, code] of Object.entries(files)) {
        if (!/\.(ts|tsx)$/.test(name)) continue;
        try {
          transformSync(code, {
            loader: name.endsWith('.tsx') ? 'tsx' : 'ts',
            format: 'esm',
            jsx: 'automatic'
          });
        } catch (error) {
          problems.push(`${name}: ${(error as Error).message}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('keeps only English texts without i18n, both languages with it', () => {
    const plain = build({ screens: ['login'], project: false });
    const rich = build({ screens: ['login'], project: false, i18n: true });
    expect(plain['src/screens/login/texts.ts']).not.toContain('pt:');
    expect(plain['src/screens/login/texts.ts']).toContain('as const');
    expect(rich['src/screens/login/texts.ts']).toContain('pt:');
    expect(rich['src/i18n.tsx']).toContain('LocaleProvider');
    expect(build({ i18n: true })['src/providers.tsx']).toContain('LocaleProvider');
    expect(build({ i18n: true })['src/locale-switch.tsx']).toContain('useLocale');
  });

  it('strips the Portuguese block cleanly', () => {
    const text = englishOnly("export const texts = {\n  en: {\n    a: 'x'\n  },\n  pt: {\n    a: 'y'\n  }\n} as const;\n");
    expect(text).toBe("export const texts = {\n  en: {\n    a: 'x'\n  }\n} as const;\n");
  });

  it('a single screen download has the screen and no project files', () => {
    const files = build({ screens: ['dashboard'], project: false });
    expect(Object.keys(files).sort()).toEqual([
      'README.md',
      'app/dashboard/page.tsx',
      'src/i18n.ts',
      'src/screens/dashboard/Screen.tsx',
      'src/screens/dashboard/texts.ts'
    ]);
    expect(Object.keys(build({ screens: ['dashboard'], project: false, framework: 'vite' }))).not.toContain('package.json');
  });

  it('uses only ForgeKC and React in the screens', () => {
    for (const [file, source] of Object.entries(sources)) {
      if (!file.endsWith('Screen.tsx')) continue;
      const modules = [...source.matchAll(/from '([^']+)'/g)].map((m) => m[1]!);
      for (const module of modules) expect(module.startsWith('@forgekc/') || module === 'react' || module.startsWith('../../') || module.startsWith('./'), `${file}: ${module}`).toBe(true);
    }
  });

  it('rejects an unknown screen', () => {
    expect(() => build({ screens: ['nope'] })).toThrow('Unknown screen');
  });
});

describe('admin starter', () => {
  const admin = (options: Partial<TemplateOptions> = {}) => build({ starter: 'admin', ...options });

  it('is listed with every screen it renders', () => {
    const [starter] = projects;
    expect(starter?.id).toBe('admin');
    for (const id of starter!.screens) expect(ids).toContain(id);
  });

  it('builds a Next site with one catch-all route', () => {
    const files = admin();
    expect(files['app/[[...slug]]/page.tsx']).toContain('AdminApp');
    expect(files['src/admin/AdminApp.tsx']).toContain('Sidebar');
    expect(files['app/page.tsx']).toBeUndefined();
    expect(Object.keys(files).filter((file) => /^app\/[a-z-]+\/page\.tsx$/.test(file))).toEqual([]);
    for (const id of projects[0]!.screens) expect(files[`src/screens/${id}/Screen.tsx`], id).toBeTruthy();
  });

  it('builds a Vite site that hands the hash to AdminApp', () => {
    const files = admin({ framework: 'vite', i18n: true });
    expect(files['src/App.tsx']).toContain('<AdminApp');
    expect(files['src/admin/texts.ts']).toContain('pt:');
    expect(files['README.md']).toContain('admin starter');
  });

  it('rejects an unknown project', () => {
    expect(() => admin({ starter: 'nope' })).toThrow('Unknown project');
  });
});
