/**
 * Builds the files of a downloaded template from the screen sources.
 *
 * Pure: it takes the source map (`screens/<id>/Screen.tsx`, `texts.ts`, `i18n.ts`, ...) and returns
 * `{ path: content }`, so the site and the tests use the same code.
 */

export type TemplateFramework = 'next' | 'vite';

export interface TemplateScreen {
  id: string;
  title: string;
  description: string;
  components: string[];
}

/** A whole site made of the screens, such as the admin starter. */
export interface TemplateProject {
  id: string;
  title: string;
  description: string;
  screens: string[];
}

export interface TemplateOptions {
  /** Screen ids to include. */
  screens: string[];
  /** Id of a project (for example `admin`): builds the whole site and ignores `screens`. */
  starter?: string;
  framework: TemplateFramework;
  i18n: boolean;
  /** `true` builds a runnable project; `false` only the screens and the lines to wire them. */
  project: boolean;
}

export type TemplateSources = Record<string, string>;
export type TemplateVersions = Record<string, string>;

const PACKAGES = ['react', 'styles', 'core', 'behaviors', 'tokens'] as const;

/** Name of the component each route renders, from the screen id (`crud-list` -> `CrudList`). */
export const componentName = (id: string) =>
  id
    .split('-')
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join('');

/** Removes the Portuguese block from a `texts.ts` file when the project has no i18n. */
export function englishOnly(source: string): string {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line === '  pt: {');
  if (start < 0) return source;
  let end = start + 1;
  while (end < lines.length && lines[end] !== '  }') end += 1;
  lines.splice(start, end - start + 1);
  const enEnd = start - 1;
  if (lines[enEnd] === '  },') lines[enEnd] = '  }';
  return lines.join('\n');
}

const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';

/** Handlers each screen needs from its route; the rest of the props have working defaults. */
const WIRING: Record<string, { next: string; vite: string }> = {
  login: { next: ' onSuccess={() => router.push("/")}', vite: ' onSuccess={() => navigate("/")}' },
  error: { next: ' onHome={() => router.push("/")} onRetry={() => router.refresh()}', vite: ' onHome={() => navigate("/")} onRetry={() => location.reload()}' }
};

function dependencies(framework: TemplateFramework, versions: TemplateVersions) {
  const forge = Object.fromEntries(PACKAGES.map((name) => [`@forgekc/${name}`, versions[name] ?? 'latest']));
  return framework === 'next'
    ? { next: '^16.0.0', react: '^19.0.0', 'react-dom': '^19.0.0', ...forge }
    : { react: '^19.0.0', 'react-dom': '^19.0.0', ...forge };
}

function providers(i18n: boolean): string {
  return `'use client';

import type { ReactNode } from 'react';
import { ConfirmProvider, ForgeKCProvider, ToastProvider } from '@forgekc/react';
${i18n ? "import { LocaleProvider } from './i18n';\n" : ''}
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ForgeKCProvider>
      <ToastProvider>
        <ConfirmProvider>
          ${i18n ? '<LocaleProvider>{children}</LocaleProvider>' : '{children}'}
        </ConfirmProvider>
      </ToastProvider>
    </ForgeKCProvider>
  );
}
`;
}

const LOCALE_SWITCH = `'use client';

import { Select } from '@forgekc/react';
import { useLocale } from './i18n';

export function LocaleSwitch() {
  const { locale, setLocale } = useLocale();
  return (
    <Select
      label="Language"
      value={locale}
      onChange={(value) => setLocale(value === 'pt' ? 'pt' : 'en')}
      options={[
        { value: 'en', label: 'English' },
        { value: 'pt', label: 'Português' }
      ]}
    />
  );
}
`;

function nextRoute(id: string): string {
  const wiring = WIRING[id]?.next ?? '';
  const name = componentName(id);
  const needsRouter = wiring.includes('router');
  return `'use client';

${needsRouter ? "import { useRouter } from 'next/navigation';\n" : ''}import ${name} from '../../src/screens/${id}/Screen';

export default function Page() {
${needsRouter ? '  const router = useRouter();\n' : ''}  return <${name}${wiring} />;
}
`;
}

function nextProject(screens: TemplateScreen[], i18n: boolean, versions: TemplateVersions): Record<string, string> {
  const files: Record<string, string> = {
    'package.json': json({
      name: 'forgekc-app',
      private: true,
      scripts: { dev: 'next dev', build: 'next build', start: 'next start' },
      dependencies: dependencies('next', versions),
      devDependencies: { typescript: '^5.0.0', '@types/node': '^22.0.0', '@types/react': '^19.0.0', '@types/react-dom': '^19.0.0' }
    }),
    'tsconfig.json': json({
      compilerOptions: {
        target: 'ES2022',
        lib: ['dom', 'dom.iterable', 'esnext'],
        module: 'esnext',
        moduleResolution: 'bundler',
        jsx: 'preserve',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        isolatedModules: true,
        incremental: true,
        plugins: [{ name: 'next' }]
      },
      include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'],
      exclude: ['node_modules']
    }),
    'next.config.mjs': 'export default { reactStrictMode: true };\n',
    'src/providers.tsx': providers(i18n),
    'app/layout.tsx': `import type { ReactNode } from 'react';
import '@forgekc/styles';
import { Providers } from '../src/providers';

export const metadata = { title: 'ForgeKC app' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
`,
    'app/page.tsx': `import Link from 'next/link';
${i18n ? "import { LocaleSwitch } from '../src/locale-switch';\n" : ''}
const SCREENS = ${json(screens.map((screen) => ({ id: screen.id, title: screen.title }))).trimEnd()};

export default function Home() {
  return (
    <main style={{ padding: '2rem', display: 'grid', gap: '1rem', maxInlineSize: '32rem' }}>
      <h1>Screens</h1>
${i18n ? '      <LocaleSwitch />\n' : ''}      <ul>
        {SCREENS.map((screen) => (
          <li key={screen.id}>
            <Link href={\`/\${screen.id}\`}>{screen.title}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
`
  };
  if (i18n) files['src/locale-switch.tsx'] = LOCALE_SWITCH;
  for (const screen of screens) files[`app/${screen.id}/page.tsx`] = nextRoute(screen.id);
  return files;
}

function viteProject(screens: TemplateScreen[], i18n: boolean, versions: TemplateVersions): Record<string, string> {
  const imports = screens.map((screen) => `import ${componentName(screen.id)} from './screens/${screen.id}/Screen';`).join('\n');
  const routes = screens
    .map((screen) => `  '/${screen.id}': () => <${componentName(screen.id)}${WIRING[screen.id]?.vite ?? ''} />`)
    .join(',\n');
  const files: Record<string, string> = {
    'package.json': json({
      name: 'forgekc-app',
      private: true,
      type: 'module',
      scripts: { dev: 'vite', build: 'tsc --noEmit && vite build', preview: 'vite preview' },
      dependencies: dependencies('vite', versions),
      devDependencies: { vite: '^7.0.0', '@vitejs/plugin-react': '^5.0.0', typescript: '^5.0.0', '@types/react': '^19.0.0', '@types/react-dom': '^19.0.0' }
    }),
    'tsconfig.json': json({
      compilerOptions: {
        target: 'ES2022',
        lib: ['dom', 'dom.iterable', 'esnext'],
        module: 'esnext',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        isolatedModules: true,
        types: ['vite/client']
      },
      include: ['src', 'vite.config.ts']
    }),
    'vite.config.ts': `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ plugins: [react()] });
`,
    'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ForgeKC app</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    'src/providers.tsx': providers(i18n),
    'src/main.tsx': `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@forgekc/styles';
import { Providers } from './providers';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <App />
    </Providers>
  </StrictMode>
);
`,
    'src/App.tsx': `import { useEffect, useState, type ReactElement } from 'react';
${imports}
${i18n ? "import { LocaleSwitch } from './locale-switch';\n" : ''}
const SCREENS = ${json(screens.map((screen) => ({ id: screen.id, title: screen.title }))).trimEnd()};

/** Hash routes keep the project free of a router; swap this for your own router when you need one. */
const navigate = (path: string) => {
  location.hash = path;
};

const routes: Record<string, () => ReactElement> = {
${routes}
};

export function App() {
  const [path, setPath] = useState(() => location.hash.slice(1) || '/');
  useEffect(() => {
    const onChange = () => setPath(location.hash.slice(1) || '/');
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const Screen = routes[path];
  if (Screen) return <Screen />;
  return (
    <main style={{ padding: '2rem', display: 'grid', gap: '1rem', maxInlineSize: '32rem' }}>
      <h1>Screens</h1>
${i18n ? '      <LocaleSwitch />\n' : ''}      <ul>
        {SCREENS.map((screen) => (
          <li key={screen.id}>
            <a href={\`#/\${screen.id}\`}>{screen.title}</a>
          </li>
        ))}
      </ul>
    </main>
  );
}
`
  };
  if (i18n) files['src/locale-switch.tsx'] = LOCALE_SWITCH;
  return files;
}

const ADMIN_NEXT_PAGE = `'use client';

import { usePathname, useRouter } from 'next/navigation';
import AdminApp from '../../src/admin/AdminApp';

export default function Page() {
  const router = useRouter();
  const path = usePathname() ?? '/';
  return <AdminApp path={path} navigate={(next) => router.push(next)} />;
}
`;

const ADMIN_VITE_APP = `import { useEffect, useState } from 'react';
import AdminApp from './admin/AdminApp';

/** Hash routes keep the project free of a router; swap this for your own router when you need one. */
export function App() {
  const [path, setPath] = useState(() => location.hash.slice(1) || '/');
  useEffect(() => {
    const onChange = () => setPath(location.hash.slice(1) || '/');
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return <AdminApp path={path} navigate={(next) => { location.hash = next; }} />;
}
`;

function adminProject(framework: TemplateFramework, screens: TemplateScreen[], i18n: boolean, versions: TemplateVersions): Record<string, string> {
  const files = framework === 'next' ? nextProject(screens, i18n, versions) : viteProject(screens, i18n, versions);
  for (const key of Object.keys(files)) {
    if (/^app\/[a-z-]+\/page\.tsx$/.test(key) || key === 'app/page.tsx') delete files[key];
  }
  if (framework === 'next') files['app/[[...slug]]/page.tsx'] = ADMIN_NEXT_PAGE;
  else files['src/App.tsx'] = ADMIN_VITE_APP;
  delete files['src/locale-switch.tsx'];
  return files;
}

function readme(options: TemplateOptions, screens: TemplateScreen[]): string {
  if (options.starter) {
    const entry =
      options.framework === 'next'
        ? '- `app/[[...slug]]/page.tsx`: hands the Next.js location to `AdminApp`.'
        : '- `src/App.tsx`: hash routing; swap it for your router.';
    return `# ForgeKC admin starter

A complete admin site built only with ForgeKC: sidebar shell, ${screens.length} screens and a router-agnostic \`AdminApp\`.

## Run it

\`\`\`bash
npm install
npm run dev
\`\`\`

## Where things are

- \`src/admin/AdminApp.tsx\`: the shell, the navigation and the route table. Add a page by adding a screen and one entry in \`pages\`.
- \`src/screens/<name>\`: one folder per screen, with working sample data. Replace the samples with calls to your API.
${entry}
${options.i18n ? 'Texts live in each `texts.ts` with English and Portuguese.' : ''}
`;
  }
  const names = screens.map((screen) => `- ${screen.title}: \`src/screens/${screen.id}\``).join('\n');
  const steps = options.project
    ? `## Run it

\`\`\`bash
npm install
npm run dev
\`\`\`
`
    : `## Add it to your app

1. Install \`@forgekc/react\` and \`@forgekc/styles\`, and import \`@forgekc/styles\` once in your root.
2. Wrap the app in \`ForgeKCProvider\`, \`ToastProvider\` and \`ConfirmProvider\`${options.i18n ? ', and in `LocaleProvider` from `src/i18n`' : ''}.
3. Render the screen from a route${options.framework === 'next' ? ': `app/<screen>/page.tsx` is included' : ''}.
`;
  return `# ForgeKC ${options.project ? 'template' : 'screens'}

${steps}
## Screens

${names}

Every screen takes its data and actions through props with working sample defaults: replace them with calls to your API.
${options.i18n ? '\nTexts live in each screen\'s `texts.ts` with English and Portuguese; add a language by adding a key there and in `src/i18n.tsx`.\n' : ''}`;
}

/** The files of the download, by path. Throws when a screen id is unknown. */
export function buildTemplate(
  options: TemplateOptions,
  sources: TemplateSources,
  catalog: TemplateScreen[],
  versions: TemplateVersions = {},
  projects: TemplateProject[] = []
): Record<string, string> {
  const starter = options.starter ? projects.find((item) => item.id === options.starter) : undefined;
  if (options.starter && !starter) throw new Error(`Unknown project: ${options.starter}`);
  const ids = starter ? starter.screens : options.screens;
  const selected = ids.map((id) => {
    const screen = catalog.find((item) => item.id === id);
    if (!screen) throw new Error(`Unknown screen: ${id}`);
    return screen;
  });
  const files: Record<string, string> = {};

  for (const screen of selected) {
    for (const name of ['Screen.tsx', 'texts.ts']) {
      const source = sources[`screens/${screen.id}/${name}`];
      if (source === undefined) throw new Error(`Missing source: screens/${screen.id}/${name}`);
      files[`src/screens/${screen.id}/${name}`] = name === 'texts.ts' && !options.i18n ? englishOnly(source) : source;
    }
  }
  if (options.i18n) files['src/i18n.tsx'] = sources['flavours/i18n.tsx']!;
  else files['src/i18n.ts'] = sources['i18n.ts']!;

  if (starter) {
    for (const name of ['AdminApp.tsx', 'texts.ts']) {
      const source = sources[`${starter.id}/${name}`];
      if (source === undefined) throw new Error(`Missing source: ${starter.id}/${name}`);
      files[`src/${starter.id}/${name}`] = name === 'texts.ts' && !options.i18n ? englishOnly(source) : source;
    }
    Object.assign(files, adminProject(options.framework, selected, options.i18n, versions));
  } else if (options.project) {
    Object.assign(files, options.framework === 'next' ? nextProject(selected, options.i18n, versions) : viteProject(selected, options.i18n, versions));
  } else if (options.framework === 'next') {
    for (const screen of selected) files[`app/${screen.id}/page.tsx`] = nextRoute(screen.id);
  }
  files['README.md'] = readme(options, selected);
  return files;
}
