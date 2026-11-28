import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadTemplates, main } from '../src/cli';

const data = loadTemplates();

let cwd: string;
let out: string[];
let err: string[];
const run = (...argv: string[]) => main(argv, { cwd, log: (line) => out.push(line), error: (line) => err.push(line) }, data);

beforeEach(() => {
  cwd = mkdtempSync(path.join(tmpdir(), 'forgekc-cli-'));
  out = [];
  err = [];
});

const project = (deps: Record<string, string>) => writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({ dependencies: deps }));

describe('forgekc', () => {
  it('shows help and the version', async () => {
    expect(await run('--help')).toBe(0);
    expect(out.join('\n')).toContain('forgekc add screen');
    out = [];
    expect(await run('--version')).toBe(0);
    expect(out[0]).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('lists the projects and the screens', async () => {
    expect(await run('list')).toBe(0);
    const text = out.join('\n');
    expect(text).toContain('admin');
    for (const screen of data.catalog) expect(text).toContain(screen.id);
  });

  it('adds a screen to a Next project and detects the framework', async () => {
    project({ next: '16.0.0' });
    expect(await run('add', 'screen', 'login')).toBe(0);
    expect(existsSync(path.join(cwd, 'src/screens/login/Screen.tsx'))).toBe(true);
    expect(existsSync(path.join(cwd, 'app/login/page.tsx'))).toBe(true);
    expect(existsSync(path.join(cwd, 'README.md'))).toBe(false);
    expect(readFileSync(path.join(cwd, 'src/screens/login/texts.ts'), 'utf8')).not.toContain('pt:');
  });

  it('adds several screens to a Vite project with i18n', async () => {
    project({ vite: '7.0.0' });
    expect(await run('add', 'screen', 'login', 'profile', '--i18n')).toBe(0);
    expect(existsSync(path.join(cwd, 'app'))).toBe(false);
    expect(existsSync(path.join(cwd, 'src/i18n.tsx'))).toBe(true);
    expect(readFileSync(path.join(cwd, 'src/screens/profile/texts.ts'), 'utf8')).toContain('pt:');
  });

  it('keeps files that exist unless --force', async () => {
    project({ next: '16.0.0' });
    mkdirSync(path.join(cwd, 'src/screens/login'), { recursive: true });
    writeFileSync(path.join(cwd, 'src/screens/login/Screen.tsx'), 'mine');
    await run('add', 'screen', 'login');
    expect(readFileSync(path.join(cwd, 'src/screens/login/Screen.tsx'), 'utf8')).toBe('mine');
    expect(out.join('\n')).toContain('= src/screens/login/Screen.tsx');
    await run('add', 'screen', 'login', '--force');
    expect(readFileSync(path.join(cwd, 'src/screens/login/Screen.tsx'), 'utf8')).not.toBe('mine');
  });

  it('writes nothing on --dry-run', async () => {
    project({ next: '16.0.0' });
    expect(await run('add', 'screen', 'login', '--dry-run')).toBe(0);
    expect(out.join('\n')).toContain('would be created');
    expect(existsSync(path.join(cwd, 'src'))).toBe(false);
  });

  it('creates the admin site in a new folder', async () => {
    expect(await run('add', 'project', 'admin', 'site', '--framework', 'vite')).toBe(0);
    const pkg = JSON.parse(readFileSync(path.join(cwd, 'site/package.json'), 'utf8'));
    expect(pkg.dependencies['@forgekc/react']).toBeTruthy();
    expect(existsSync(path.join(cwd, 'site/src/admin/AdminApp.tsx'))).toBe(true);
    expect(out.join('\n')).toContain('cd site');
  });

  it('defaults the folder name and refuses a folder that has files', async () => {
    expect(await run('add', 'project', 'admin')).toBe(0);
    expect(existsSync(path.join(cwd, 'my-admin/package.json'))).toBe(true);
    expect(await run('add', 'project', 'admin')).toBe(1);
    expect(err.join('\n')).toContain('already has files');
  });

  it('explains each failure with the next command', async () => {
    expect(await run('add', 'screen')).toBe(1);
    expect(err.pop()).toContain('forgekc add screen login');
    expect(await run('add', 'screen', 'nope')).toBe(1);
    expect(err.pop()).toContain('forgekc list');
    expect(await run('add', 'screen', 'login')).toBe(1);
    expect(err.pop()).toContain('forgekc add project admin');
    project({});
    expect(await run('add', 'screen', 'login')).toBe(1);
    expect(err.pop()).toContain('--framework');
    expect(await run('add', 'project', 'nope')).toBe(1);
    expect(await run('add', 'project', 'admin', '--framework', 'angular')).toBe(1);
    expect(await run('nope')).toBe(1);
    expect(await run('list', '--wat')).toBe(1);
  });
});
