import stats from './stats.generated.json';
import { extraPages } from './docs-pages';
import { ptPages } from './docs-pages/pt';
/**
 * Documentation content. Technical reference text stays in English for now,
 * The chrome is localized.
 */

export interface DocsSection {
  id: string;
  title: string;
  body?: string;
  bullets?: string[];
  code?: string;
}

export interface DocsPageDef {
  slug: string;
  title: string;
  intro: string;
  sections: DocsSection[];
}

export const docsPages: Record<string, DocsPageDef> = {
  overview: {
    slug: 'overview',
    title: 'ForgeKC documentation',
    intro:
      'One design system for React today, with Angular and Blazor following the same component API. This is the working reference for tokens, CSS, components and the internal app.',
    sections: [
      {
        id: 'what-you-get',
        title: 'What you get',
        bullets: [
          'Accessible components with APG keyboard behaviour and WCAG 2.2 AA checks.',
          'DTCG tokens, light and dark themes, high contrast, density and reduced motion.',
          'A real shell: AppShell, Navbar, Sidebar, Breadcrumb with the pathname mode, and Resizable panes.',
          'DataTable with sorting, filters, selection, inline editing and a responsive card list.',
          'Forms with labels, hints, errors, summaries, dirty state and async validation.',
          'A shortcut engine with profiles, scopes, remapping and collision checks.'
        ]
      },
      {
        id: 'three-commands',
        title: 'Three commands',
        body: 'Nothing is published to npm yet, so the package install below applies after the first release. The packages are installed once and the styles are loaded once. The provider owns the theme, texts and shortcuts.',
        code: '# Not on npm yet (release pending). Until then run the monorepo: pnpm install && pnpm dev\n# After the first release:\npnpm add @forgekc/react @forgekc/styles @forgekc/core\n\nimport \'@forgekc/styles\';\n\n<ForgeKCProvider>\n  <App />\n</ForgeKCProvider>'
      },
      {
        id: 'choose-a-path',
        title: 'Choose a path',
        bullets: [
          'New application: start with Getting started and the reference app.',
          'Styling: read CSS and themes for layers, tokens and the theme axes.',
          'Component API: open the Components catalog and pick a page.',
          'Customising: read the Guides, especially How to edit and Eject.',
          'Architecture: see the layers, packages and decision records.'
        ]
      },
      {
        id: 'reference-app',
        title: 'Reference app',
        body: 'The repository ships a runnable internal app. It uses the same packages you install, so you can compare the documentation with real screens.',
        code: 'pnpm install\npnpm dev\n# demo: http://localhost:3000\n# site: http://localhost:3200'
      }
    ]
  },
  'getting-started': {
    slug: 'getting-started',
    title: 'Getting started',
    intro: 'Three steps from an empty application to the shell, then one component to prove the setup.',
    sections: [
      {
        id: 'install',
        title: '1. Install the packages',
        body: 'React components, the styles bundle and the shared core. Not published to npm yet: use the monorepo until the first release.',
        code: '# Not on npm yet (release pending). Until then run the monorepo: pnpm install && pnpm dev\n# After the first release:\npnpm add @forgekc/react @forgekc/styles @forgekc/core'
      },
      {
        id: 'styles',
        title: '2. Load the styles once',
        body: 'One layered bundle contains the reset, the tokens, the base and the component styles.',
        code: "import '@forgekc/styles';"
      },
      {
        id: 'provider',
        title: '3. Wrap the application',
        body: 'The provider owns the theme mode, the texts and the shortcut engine.',
        code: "import { ForgeKCProvider } from '@forgekc/react';\n\n<ForgeKCProvider>\n  <App />\n</ForgeKCProvider>"
      },
      {
        id: 'component',
        title: '4. Use a component',
        code: "import { Button, Input, FormField } from '@forgekc/react';\n\n<FormField label=\"Project name\">\n  <Input placeholder=\"Apollo\" />\n</FormField>\n<Button>Save</Button>"
      },
      {
        id: 'next',
        title: '5. Next steps',
        bullets: [
          'Read CSS and themes before you override a token.',
          'Open the Components catalog for the full API of each component.',
          'Read How to edit in the Guides before forking or ejecting a component.'
        ]
      }
    ]
  },
  principles: {
    slug: 'principles',
    title: 'Principles',
    intro: 'The rules that decide what goes into ForgeKC and what stays out.',
    sections: [
      {
        id: 'accessibility',
        title: 'Accessibility is a requirement',
        body: 'Components follow the APG patterns, keep a visible focus, never rely on colour alone and are checked with axe at WCAG 2.2 AA. Keyboard behaviour is part of the component, not an optional extra.'
      },
      {
        id: 'spa',
        title: 'SPA by principle',
        body: 'Internal navigation never reloads the document. Links use the host router, forms always prevent the native submit, and overlays are managed by a layer stack so Escape closes the topmost surface first.'
      },
      {
        id: 'zero-runtime',
        title: 'Zero runtime dependencies',
        body: 'The packages do not depend on another UI library at runtime. Development tools are listed and licensed separately; shared behaviour lives in @forgekc/behaviors and the core kit.'
      },
      {
        id: 'one-system',
        title: 'One system, three frameworks',
        body: 'React is the first adapter. Angular and Blazor follow the same class, data-attribute and text contract so the same end-to-end tests can run against each demo.'
      },
      {
        id: 'honest-limits',
        title: 'Honest limits',
        body: 'The site only shows measured numbers. If a feature is planned, it is labelled planned; if a test is not automated, it is listed as a manual step.'
      },
      {
        id: 'clean-room',
        title: 'Clean-room and provenance',
        body: 'Specifications are written before the code from public standards. Third-party source, CSS, tests and documentation text are not copied; every component records its provenance.'
      }
    ]
  },
  css: {
    slug: 'css',
    title: 'CSS and themes',
    intro: 'How the layers, tokens and theme axes fit together, and how to customize them without fighting the system.',
    sections: [
      {
        id: 'layers',
        title: 'CSS layers',
        body: 'The stylesheet declares the cascade order before any rule: reset, tokens, base, components and states. Your own CSS stays unlayered and therefore wins without !important.',
        code: '@layer fkc.reset, fkc.tokens, fkc.base, fkc.components, fkc.states;\n\n@import \'@forgekc/styles\';'
      },
      {
        id: 'tokens',
        title: 'Tokens',
        body: 'Tokens are authored in DTCG JSON and generated as CSS variables and TypeScript constants. Components reference semantic tokens such as --fkc-color-primary and --fkc-space-3 instead of literal values.',
        code: ':root {\n  --fkc-color-primary: #6c63ff;\n  --fkc-space-3: 0.75rem;\n  --fkc-radius-md: 6px;\n}'
      },
      {
        id: 'themes',
        title: 'Theme axes',
        body: 'Mode, theme, contrast and density are independent attributes. Components do not need per-theme CSS; the tokens change underneath them.',
        code: '<html data-mode="dark" data-theme="default" data-contrast="high" data-density="compact">'
      },
      {
        id: 'rtl',
        title: 'Logical properties and RTL',
        body: 'Spacing and positioning use logical properties (margin-inline, inset-block-start, border-inline-end), so the same CSS works in right-to-left languages. Directional icons flip automatically.'
      },
      {
        id: 'customize',
        title: 'Customizing',
        body: 'Prefer token overrides and documented variants before overriding component internals. Component variables are scoped (for example --fkc-button-bg) so a local override stays local.',
        code: '.brand .fkc-button {\n  --fkc-button-bg: var(--fkc-color-info);\n  --fkc-button-bg-hover: var(--fkc-color-info-hover);\n}'
      },
      {
        id: 'motion',
        title: 'Motion, contrast and print',
        body: 'prefers-reduced-motion collapses durations to 1ms, prefers-contrast raises the semantic pairs to 7:1, forced-colors maps focus and boundaries to system colours, and print hides the shell chrome.'
      }
    ]
  },
  foundations: {
    slug: 'foundations',
    title: 'Foundations',
    intro: 'Configuration, API conventions, layout and security rules that keep every component consistent.',
    sections: [
      {
        id: 'configuration',
        title: 'Configuration',
        body: 'One forgekc.config.json drives component defaults, texts, shortcuts, storage and security. The schema is the source of the generated TypeScript and C# types.',
        code: '{\n  "theme": { "mode": "system" },\n  "components": { "defaults": { "Button": { "size": "md" } } },\n  "shortcuts": { "profile": "minimal" }\n}'
      },
      {
        id: 'api',
        title: 'API conventions',
        body: 'Handlers report values, not events. Controlled and uncontrolled props follow the open/onOpenChange, value/onChange and defaultValue vocabulary. The component root keeps the hook classes and data attributes.'
      },
      {
        id: 'layout',
        title: 'Layout and containers',
        body: 'Components respond to their container, not the viewport. DataTable, Pagination and Resizable change shape with the space they receive, so the same screen works in a sidebar or a full page.'
      },
      {
        id: 'security',
        title: 'Security',
        body: 'Client-side checks improve the experience; the server revalidates everything. Forms prevent double submits, rich content without a sanitizer renders as text, and uploads validate type and size. See the Security guide for the full list.'
      }
    ]
  },
  guides: {
    slug: 'guides',
    title: 'Guides',
    intro: 'Task-focused walkthroughs: edit, localize, update, eject and record provenance.',
    sections: [
      {
        id: 'edit',
        title: 'How to edit a component',
        body: 'Start with the public API: props, variants and tokens. If the change is local, override a component token on a wrapper; if it is a new behaviour, compose the primitives instead of editing the internals.',
        code: '// 1) props\n<Button variant="secondary" size="sm">Save</Button>\n\n// 2) tokens\n.brand .fkc-button { --fkc-button-bg: var(--fkc-color-info); }\n\n// 3) compose\n<Popover trigger={<Button>Details</Button>}>\n  <ProjectSummary />\n</Popover>'
      },
      {
        id: 'copy-live',
        title: 'Copy and edit examples',
        body: 'Every code block has a copy control. The component pages render a live example from the same component you install, so you can compare the snippet with the result before copying it into your app.'
      },
      {
        id: 'i18n',
        title: 'Internationalisation (opt-in)',
        body: 'With i18n off, the English keys in messages.en.json and your texts overrides are used. Enabling i18n adds ICU plurals, locale detection and runtime switching without changing the component API.'
      },
      {
        id: 'update',
        title: 'Update and migration (planned)',
        body: 'Planned for the CLI: forgekc update plans the change, shows a diff and applies it with a three-way merge. User code is never overwritten; conflicts are reported with markers and can be continued or rolled back.'
      },
      {
        id: 'eject',
        title: 'Eject (planned)',
        body: 'Planned for the CLI: eject copies a component and its dependencies into your project. It keeps compiling and stops receiving updates, which is the right choice when a product needs a permanent local fork.'
      },
      {
        id: 'provenance',
        title: 'Provenance',
        body: 'Every component records authors, date, declaration and references. The release also produces a CycloneDX SBOM and the third-party notices file.'
      }
    ]
  },
  cli: {
    slug: 'cli',
    title: 'CLI',
    intro: 'Add ready-made screens to your project, or create a complete admin site.',
    sections: [
      {
        id: 'commands',
        title: 'Commands',
        code: 'npx @forgekc/cli list\nnpx @forgekc/cli add screen login register\nnpx @forgekc/cli add project admin my-admin'
      },
      {
        id: 'add-screen',
        title: 'Add a screen',
        body: 'Run it inside your Next.js or Vite project. The screen and its texts are copied into src/screens, a Next.js route is created under app, and the next steps are printed. Files that already exist are kept unless you pass --force.'
      },
      {
        id: 'add-project',
        title: 'Create the admin site',
        body: 'add project admin creates a runnable site in a new folder: a sidebar shell, dashboard, projects list, order detail, profile, settings, sign in, register, password reset, maintenance and not found, all built from the screens on the Templates page.'
      },
      {
        id: 'options',
        title: 'Options',
        bullets: [
          '--framework next|vite: the framework of the files (detected from package.json inside a project)',
          '--i18n: English and Portuguese texts and the language provider',
          '--dry-run: list the files without writing them',
          '--force: overwrite files that already exist'
        ]
      },
      {
        id: 'contrast',
        title: 'Contrast check',
        body: 'The tokens package ships forgekc-contrast, which warns about literal color and background pairs below 4.5:1 in light, dark and high contrast.'
      }
    ]
  },
  architecture: {
    slug: 'architecture',
    title: 'Architecture',
    intro: 'Why the code is split into layers and packages, and where each responsibility lives.',
    sections: [
      {
        id: 'layers',
        title: 'Layers',
        body: 'Tokens produce CSS and types; styles own the cascade; behaviours are framework-free controllers; core holds the icon set, dates and shortcuts; adapters render the components; the CLI scaffolds and updates.',
        bullets: [
          'L1 tokens and styles',
          'L2 behaviours (positioner, layer stack, focus, roving focus, collection, typeahead, shortcuts)',
          'L3 core (icons, date kit, messages, shortcut engine)',
          'L4 adapters (React today, Angular and Blazor next)',
          'L5 CLI and templates'
        ]
      },
      {
        id: 'packages',
        title: 'Packages',
        body: 'Tokens, styles, behaviors, core and React are public packages with one synchronized version line. Angular, Blazor, i18n and locale packs follow. The demo and site are private and ignored by changesets.'
      },
      {
        id: 'primitives',
        title: 'Primitives first',
        body: 'Interaction lives in tested primitives, not in components. Positioner, LayerStack, FocusScope, RovingFocus, Typeahead, CollectionModel and ShortcutEngine are used by several components and can be reused by other adapters.'
      },
      {
        id: 'decisions',
        title: 'Decision records',
        body: 'Irreversible decisions are recorded before the code: browser baseline, behaviour controllers, calendar dates, Next.js SPA and snippet scanning. Each decision gets a short written record.'
      }
    ]
  },
  status: {
    slug: 'status',
    title: 'Project status',
    intro: 'Measured status, not a marketing page. React is usable today; Angular and Blazor are next.',
    sections: [
      {
        id: 'metrics',
        title: 'Current metrics',
        bullets: [
          `${stats.unit} unit tests across the monorepo packages.`,
          `${stats.e2e} end-to-end checks in a real browser, including axe WCAG 2.2 AA.`,
          `${stats.stories} Storybook stories checked with axe.`,
          `${stats.contracts} component contracts and the portal utility.`,
          `DataTable bundle measured at ${stats.dataTableGzipKb} KB gzip, below the 50 KB budget.`
        ]
      },
      {
        id: 'gates',
        title: 'Gates',
        bullets: [
          'G3: React Level A, one real app and the design-system DoD — ready, with the manual screen-reader pass open.',
          'G4: DataTable, layout and shortcuts in an internal app — reached by the workspace app.',
          'G7: Angular adapter with the same end-to-end suite.',
          'G8: Blazor adapter with the same end-to-end suite.'
        ]
      },
      {
        id: 'known',
        title: 'Known gaps',
        bullets: [
          'The name and domains are still pending the final trademark checks.',
          'The manual screen-reader review (NVDA/VoiceOver) is still open.',
          'The Angular and Blazor adapters, the CLI and the first npm release are not built or published yet.'
        ]
      }
    ]
  }
};

export interface DocsNavItem {
  slug: string;
  label: string;
  kind?: 'components';
  /** Heading shown above the first item of a section. */
  section?: string;
}

const baseNav: DocsNavItem[] = [
  { slug: 'overview', label: 'Overview' },
  { slug: 'getting-started', label: 'Getting started' },
  { slug: 'principles', label: 'Principles' },
  { slug: 'css', label: 'CSS and themes' },
  { slug: 'foundations', label: 'Foundations' },
  { slug: 'components', label: 'Components', kind: 'components' },
  { slug: 'icons', label: 'Icons' },
  { slug: 'templates', label: 'Templates' },
  { slug: 'guides', label: 'Guides' },
  { slug: 'cli', label: 'CLI' },
  { slug: 'architecture', label: 'Architecture' },
  { slug: 'status', label: 'Status' }
];

for (const page of extraPages) docsPages[page.slug] = page;

/** Sections of the side menu, in order. A page not listed here goes at the end of Guides. */
const navSections: Array<{ title: string; slugs: string[] }> = [
  { title: 'Getting started', slugs: ['overview', 'getting-started', 'install', 'approach', 'principles', 'css-variables', 'javascript', 'browsers-devices', 'accessibility'] },
  { title: 'Guides', slugs: ['guides', 'guide-nextjs', 'guide-vite', 'guide-webpack', 'contribute', 'migration'] },
  { title: 'Customize', slugs: ['css', 'customize-options', 'customize-theme', 'customize-components', 'providers', 'motion-and-rtl'] },
  { title: 'Layout', slugs: ['foundations', 'layout', 'layout-grid', 'layout-breakpoints', 'z-index-layers'] },
  { title: 'Content', slugs: ['typography', 'icons'] },
  { title: 'Forms', slugs: ['forms', 'forms-overview', 'forms-validation'] },
  { title: 'Components', slugs: ['components'] },
  { title: 'Templates', slugs: ['templates'] },
  { title: 'Helpers', slugs: ['helpers'] },
  { title: 'Reference', slugs: ['cli', 'architecture', 'changelog', 'status'] }
];

const known = new Map<string, DocsNavItem>(baseNav.map((item) => [item.slug, item]));
for (const page of extraPages) if (!known.has(page.slug)) known.set(page.slug, { slug: page.slug, label: page.title });
const listed = new Set(navSections.flatMap((section) => section.slugs));
const unlisted = [...known.keys()].filter((slug) => !listed.has(slug));

export const docsNav: DocsNavItem[] = navSections.flatMap((section) => {
  const slugs = section.title === 'Guides' ? [...section.slugs, ...unlisted] : section.slugs;
  return slugs
    .map((slug) => known.get(slug))
    .filter((item): item is DocsNavItem => Boolean(item))
    .map((item, index) => (index === 0 ? { ...item, section: section.title } : item));
});

export function docsPage(slug: string, locale = 'en'): DocsPageDef | undefined {
  const english = docsPages[slug];
  if (locale !== 'pt-AO') return english;
  const translated = ptPages[slug];
  if (!translated) return english;
  // Code snippets are language-neutral: keep the English page's snippet for the same section.
  return {
    ...translated,
    sections: translated.sections.map((section) => ({
      ...section,
      code: section.code ?? english?.sections.find((item) => item.id === section.id)?.code
    }))
  };
}
