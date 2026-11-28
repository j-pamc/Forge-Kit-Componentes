import type { DocsPageDef } from '../docs';

/** Content is written by a task brief; an empty page is not published. */
export const page: DocsPageDef = {
  slug: 'install',
  title: 'Install',
  intro:
    'ForgeKC is not on npm yet, so the supported way to use it today is to clone the monorepo, install the workspace with pnpm and run the demo or the site locally.',
  sections: [
    {
      id: 'requirements',
      title: 'Requirements',
      body: 'The root package.json pins the package manager with packageManager: pnpm@12.18.0; pnpm installs that version itself when Corepack is enabled. It does not declare an engines field, so the Node requirement comes from README.md, which asks for Node 24 or newer.',
      code: 'node --version   # 24 or newer (README.md)\ncorepack enable  # provides pnpm 12.18.0 from package.json\npnpm --version'
    },
    {
      id: 'clone-and-install',
      title: 'Clone and install',
      body: 'The repository is a pnpm workspace. pnpm-workspace.yaml covers packages/* and apps/* and allows the esbuild build script; every other dependency must install without lifecycle scripts. Run a single install from the repository root so the workspace links resolve.',
      code: 'git clone <repository-url> forgekc\ncd forgekc\npnpm install'
    },
    {
      id: 'run-the-demo',
      title: 'Run the demo',
      body: 'pnpm dev first builds the shared packages (@forgekc/core, @forgekc/behaviors, @forgekc/styles and @forgekc/tokens) with turbo, then starts the Next.js demo app from apps/demo-next/package.json. The demo listens on http://localhost:3000 and includes /showcase, /workspace and the front screens.',
      code: 'pnpm dev\n# demo: http://localhost:3000'
    },
    {
      id: 'run-the-site',
      title: 'Run the site',
      body: 'pnpm dev:site runs the same package builds and then starts the documentation site with next dev -p 3200, as defined in apps/site/package.json. The site listens on http://localhost:3200 and serves the English pages plus /pt-AO, /fr and /es.',
      code: 'pnpm dev:site\n# site: http://localhost:3200'
    },
    {
      id: 'verify-the-install',
      title: 'Verify the install',
      body: 'pnpm typecheck runs turbo typecheck, which first builds each project\'s workspace dependencies, and pnpm test runs the unit tests with the same dependency builds. pnpm test:e2e builds both Next apps and then runs Playwright against them, so it needs the browser binaries installed by Playwright.',
      code: 'pnpm typecheck\npnpm test'
    },
    {
      id: 'not-on-npm',
      title: 'Not published to npm',
      body: 'Nothing is published to npm yet, so there is no pnpm add step that works today. packages/react/package.json already declares version 0.0.1 and publishConfig with public access and provenance, and releases are prepared with changesets (pnpm changeset, pnpm release), but the first publish has not happened. This page will only list an install command once a release exists.',
      bullets: [
        'Do not add @forgekc packages from the registry; use the workspace packages.',
        'The getting-started page in apps/site/lib/docs.ts still marks the install command as pending the first release.',
        'The demo and the site consume the packages through workspace:* links, not through npm.'
      ]
    },
    {
      id: 'consumer-packages',
      title: 'The three packages an app imports',
      body: 'A React consumer app imports three packages: @forgekc/react for components and ForgeKCProvider, @forgekc/styles for the single layered CSS bundle, and @forgekc/core for the icon set, the Gregorian date kit and the shortcut engine. @forgekc/behaviors is pulled in as a peer of the React package, and @forgekc/tokens is the build input for @forgekc/styles.\n\nTo ship only the CSS you use, import @forgekc/styles/base.css once and then individual entries such as @forgekc/styles/components/button.css; the generated dist/components/manifest.json lists any other component each entry depends on.',
      code: "import '@forgekc/styles';\nimport { ForgeKCProvider, Button, Icon } from '@forgekc/react';\nimport { createShortcutEngine } from '@forgekc/core';\n\nconst shortcuts = createShortcutEngine();\nshortcuts.register({\n  id: \"save\",\n  keys: 'Mod+S',\n  run: (event) => {\n    event.preventDefault?.();\n    document.querySelector('form')?.requestSubmit();\n  }\n});\n\nexport function App() {\n  return (\n    <ForgeKCProvider>\n      <Button icon={<Icon name=\"check\" />}>Save</Button>\n    </ForgeKCProvider>\n  );\n}"
    }
  ]
};
