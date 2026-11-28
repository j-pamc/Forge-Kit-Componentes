import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  buildTemplate,
  componentName,
  type TemplateFramework,
  type TemplateProject,
  type TemplateScreen,
  type TemplateSources,
  type TemplateVersions
} from './template-build';

export interface CliIo {
  /** Folder the command runs in. */
  cwd: string;
  log: (line: string) => void;
  error: (line: string) => void;
}

export interface TemplateData {
  catalog: TemplateScreen[];
  projects: TemplateProject[];
  versions: TemplateVersions;
  sources: TemplateSources;
}

/** The screens and projects shipped with this version; read from disk so nothing needs the network. */
export function loadTemplates(): TemplateData {
  const file = new URL('../data/templates.json', import.meta.url);
  return JSON.parse(readFileSync(file, 'utf8')) as TemplateData;
}

const readVersion = (): string => {
  const file = new URL('../package.json', import.meta.url);
  return (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version;
};

const HELP = `forgekc: ready-made ForgeKC screens and sites

Usage
  forgekc list
  forgekc add screen <name...> [options]
  forgekc add project <name> [folder] [options]

Options
  --framework <next|vite>   Framework of the files (detected from package.json inside a project)
  --i18n                    Include English and Portuguese texts and the language provider
  --dry-run                 Show what would be written and write nothing
  --force                   Overwrite files that already exist
  -h, --help                Show this help
  -v, --version             Show the version

Examples
  forgekc add screen login register
  forgekc add project admin my-admin --framework vite --i18n`;

interface Parsed {
  positionals: string[];
  framework?: string;
  i18n?: boolean;
  dryRun: boolean;
  force: boolean;
  help: boolean;
  version: boolean;
  unknown: string[];
}

function parse(argv: string[]): Parsed {
  const result: Parsed = { positionals: [], dryRun: false, force: false, help: false, version: false, unknown: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === '--help' || arg === '-h') result.help = true;
    else if (arg === '--version' || arg === '-v') result.version = true;
    else if (arg === '--dry-run') result.dryRun = true;
    else if (arg === '--force') result.force = true;
    else if (arg === '--i18n') result.i18n = true;
    else if (arg === '--no-i18n') result.i18n = false;
    else if (arg === '--framework') result.framework = argv[(index += 1)];
    else if (arg.startsWith('--framework=')) result.framework = arg.slice('--framework='.length);
    else if (arg.startsWith('-')) result.unknown.push(arg);
    else result.positionals.push(arg);
  }
  return result;
}

function detectFramework(cwd: string): TemplateFramework | undefined {
  const file = path.join(cwd, 'package.json');
  if (!existsSync(file)) return undefined;
  const pkg = JSON.parse(readFileSync(file, 'utf8')) as { dependencies?: object; devDependencies?: object };
  const all = { ...pkg.dependencies, ...pkg.devDependencies };
  if ('next' in all) return 'next';
  if ('vite' in all) return 'vite';
  return undefined;
}

function isFramework(value: string | undefined): value is TemplateFramework {
  return value === 'next' || value === 'vite';
}

const isEmptyDir = (folder: string) => !existsSync(folder) || readdirSync(folder).length === 0;

function write(root: string, files: Record<string, string>, options: { force: boolean; dryRun: boolean }) {
  const created: string[] = [];
  const kept: string[] = [];
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    if (existsSync(target) && !options.force) {
      kept.push(name);
      continue;
    }
    if (!options.dryRun) {
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
    created.push(name);
  }
  return { created, kept };
}

function report(io: CliIo, result: { created: string[]; kept: string[] }, dryRun: boolean) {
  io.log(dryRun ? 'Files that would be created:' : 'Created:');
  for (const name of result.created) io.log(`  + ${name}`);
  if (result.kept.length > 0) {
    io.log('Kept (already exist, use --force to overwrite):');
    for (const name of result.kept) io.log(`  = ${name}`);
  }
}

function listTemplates(io: CliIo, data: TemplateData) {
  io.log('Projects');
  for (const project of data.projects) io.log(`  ${project.id.padEnd(16)}${project.title}: ${project.screens.length} screens`);
  io.log('\nScreens');
  for (const screen of data.catalog) io.log(`  ${screen.id.padEnd(16)}${screen.title}`);
  return 0;
}

function addScreens(io: CliIo, data: TemplateData, args: Parsed): number {
  const ids = args.positionals.slice(2);
  if (ids.length === 0) {
    io.error('Name the screen to add.\n  Try:  forgekc add screen login\n  List: forgekc list');
    return 1;
  }
  const unknown = ids.filter((id) => !data.catalog.some((screen) => screen.id === id));
  if (unknown.length > 0) {
    io.error(`Unknown screen: ${unknown.join(', ')}.\n  See the names with:  forgekc list`);
    return 1;
  }
  if (!existsSync(path.join(io.cwd, 'package.json'))) {
    io.error('No package.json here, so this is not a project folder.\n  Run it inside your project, or start a new site:  forgekc add project admin my-admin');
    return 1;
  }
  const framework = args.framework ?? detectFramework(io.cwd);
  if (!isFramework(framework)) {
    io.error(
      args.framework
        ? `Unknown framework: ${args.framework}.\n  Use --framework next or --framework vite`
        : 'Could not tell if this is Next.js or Vite.\n  Say it:  forgekc add screen ' + ids.join(' ') + ' --framework next'
    );
    return 1;
  }
  const i18n = args.i18n ?? existsSync(path.join(io.cwd, 'src', 'i18n.tsx'));

  const files = buildTemplate({ screens: ids, framework, i18n, project: false }, data.sources, data.catalog, data.versions, data.projects);
  delete files['README.md'];
  const result = write(io.cwd, files, args);
  report(io, result, args.dryRun);

  io.log('\nNext');
  io.log('  1. npm install @forgekc/react @forgekc/styles   (skip if already installed)');
  io.log("  2. import '@forgekc/styles' once in your root, and wrap the app in ForgeKCProvider, ToastProvider and ConfirmProvider" + (i18n ? ', and in LocaleProvider from src/i18n' : ''));
  if (framework === 'vite') {
    io.log('  3. Render the screen from your router:');
    for (const id of ids) io.log(`       import ${componentName(id)} from './screens/${id}/Screen'`);
  } else {
    io.log(`  3. The routes are in app/${ids.join(', app/')}: open /${ids[0]}`);
  }
  return 0;
}

function addProject(io: CliIo, data: TemplateData, args: Parsed): number {
  const [, , id, folderName] = args.positionals;
  if (!id) {
    io.error('Name the project to create.\n  Try:  forgekc add project admin my-admin\n  List: forgekc list');
    return 1;
  }
  if (!data.projects.some((project) => project.id === id)) {
    io.error(`Unknown project: ${id}.\n  See the names with:  forgekc list`);
    return 1;
  }
  const framework = args.framework ?? 'next';
  if (!isFramework(framework)) {
    io.error(`Unknown framework: ${framework}.\n  Use --framework next or --framework vite`);
    return 1;
  }
  const folder = folderName ?? `my-${id}`;
  const root = path.resolve(io.cwd, folder);
  if (!isEmptyDir(root) && !args.force) {
    io.error(`${folder} already has files.\n  Pick another folder:  forgekc add project ${id} other-folder\n  Or write into it anyway:  forgekc add project ${id} ${folder} --force`);
    return 1;
  }

  const files = buildTemplate({ screens: [], starter: id, framework, i18n: args.i18n ?? false, project: true }, data.sources, data.catalog, data.versions, data.projects);
  const result = write(root, files, { force: true, dryRun: args.dryRun });
  report(io, result, args.dryRun);
  io.log(`\nNext\n  cd ${folder}\n  npm install\n  npm run dev`);
  return 0;
}

/** Runs the command and returns the exit code; the caller decides what to do with it. */
export async function main(argv: string[], io: CliIo, data: TemplateData = loadTemplates()): Promise<number> {
  const args = parse(argv);
  if (args.version) {
    io.log(readVersion());
    return 0;
  }
  if (args.unknown.length > 0) {
    io.error(`Unknown option: ${args.unknown.join(', ')}.\n  See the options with:  forgekc --help`);
    return 1;
  }
  const [command, kind] = args.positionals;
  if (args.help || !command) {
    io.log(HELP);
    return 0;
  }
  if (command === 'list') return listTemplates(io, data);
  if (command === 'add' && kind === 'screen') return addScreens(io, data, args);
  if (command === 'add' && kind === 'project') return addProject(io, data, args);
  io.error(`Unknown command: ${args.positionals.slice(0, 2).join(' ')}.\n  See the commands with:  forgekc --help`);
  return 1;
}
