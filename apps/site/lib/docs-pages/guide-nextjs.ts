import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'guide-nextjs',
  title: 'Next.js guide',
  intro:
    'How apps/demo-next wires ForgeKC into the Next.js App Router: the package build order, the single global styles import, the pre-paint theme script and a client providers component. Every sample below is taken from the demo that runs today.',
  sections: [
    {
      id: 'what-the-demo-uses',
      title: 'What the demo uses',
      body: 'apps/demo-next is a private App Router application on Next 16.4.5 with React 19.3.1. It depends on the workspace packages @forgekc/react, @forgekc/styles and @forgekc/tokens, and its scripts are dev, build, start and typecheck, all plain next commands. The root of the document is one server layout; interaction lives in the client components it renders.',
      code: '// apps/demo-next/package.json (excerpt)\n"dependencies": {\n  "@forgekc/react": "workspace:*",\n  "@forgekc/styles": "workspace:*",\n  "@forgekc/tokens": "workspace:*",\n  "next": "16.4.5",\n  "react": "19.3.1",\n  "react-dom": "19.3.1"\n}'
    },
    {
      id: 'build-order',
      title: 'Build the packages before next dev',
      body: 'The React package points its main and types fields at dist/index.js and dist/index.d.ts, so Next imports compiled output, not TypeScript source. The root dev script runs turbo build for @forgekc/core, @forgekc/behaviors, @forgekc/styles and @forgekc/tokens first and only then starts next dev. next.config.mjs has no transpilePackages entry; the demo relies on those prebuilt dist files instead. Running next dev on its own, without that build step, uses stale or missing output. The config otherwise only enables reactStrictMode, sets agentRules to false so the AI-only files stay out of the repository, and the app navigates client-side and never reloads the document.',
      code: '// package.json (root, dev script)\nturbo run build --filter=@forgekc/core --filter=@forgekc/behaviors --filter=@forgekc/styles --filter=@forgekc/tokens\n&& pnpm --filter @forgekc/demo-next dev\n\n// apps/demo-next/next.config.mjs\nconst nextConfig = {\n  reactStrictMode: true,\n  agentRules: false\n};\n\nexport default nextConfig;'
    },
    {
      id: 'global-styles',
      title: 'Global styles in the root layout',
      body: 'The layout imports @forgekc/styles once, before the app stylesheet. That single bundle carries the layers, tokens and reset; apps/demo-next/app/globals.css then adds demo-only rules on top and reads the --fkc-* custom properties. Keeping the import in the root layout avoids loading the bundle a second time from a nested layout or a page.',
      code: "// apps/demo-next/app/layout.tsx\nimport type { ReactNode } from 'react';\nimport '@forgekc/styles';\nimport './globals.css';\nimport { ThemeScript } from '@forgekc/react';\nimport { DemoProviders } from './providers';\nimport { DemoShell } from './shell';"
    },
    {
      id: 'theme-script',
      title: 'ThemeScript runs before the first paint',
      body: 'ThemeScript from packages/react/src/theme-script.tsx renders an inline script into the document head. It reads the fkc-mode cookie, falls back to system, resolves prefers-color-scheme and writes data-mode on <html> before the body is parsed. This is what prevents a flash of the wrong theme on the first paint. The <html> element carries suppressHydrationWarning because that attribute is set before React hydrates and would otherwise be reported as a mismatch.',
      code: "// apps/demo-next/app/layout.tsx\nexport default function RootLayout({ children }: { children: ReactNode }) {\n  return (\n    <html lang=\"en\" suppressHydrationWarning>\n      <head>\n        <ThemeScript />\n      </head>\n      <body>\n        <DemoProviders>\n          <DemoShell>{children}</DemoShell>\n        </DemoProviders>\n      </body>\n    </html>\n  );\n}"
    },
    {
      id: 'client-providers',
      title: 'A client providers component',
      body: 'ForgeKCProvider uses hooks, so it cannot stay in the server layout. apps/demo-next/app/providers.tsx is marked use client and holds the provider, ToastProvider and ConfirmProvider. The initial mode is read once from the data-mode attribute the theme script already wrote, guarded by a typeof document check, and stored in useState so the provider does not overwrite the pre-paint choice. CONFIG is a module-level constant, so the same config object is reused instead of being recreated on every render.',
      code: "'use client';\n\nimport { useState, type ReactNode } from 'react';\nimport { ConfirmProvider, ForgeKCProvider, ToastProvider, type Mode } from '@forgekc/react';\n\nconst CONFIG = { shortcuts: { profile: 'minimal' } };\n\nfunction initialMode(): Mode {\n  if (typeof document === 'undefined') return 'system';\n  return document.documentElement.getAttribute('data-mode') === 'dark' ? 'dark' : 'light';\n}\n\nexport function DemoProviders({ children }: { children: ReactNode }) {\n  const [mode] = useState<Mode>(initialMode);\n\n  return (\n    <ForgeKCProvider mode={mode} config={CONFIG}>\n      <ToastProvider>\n        <ConfirmProvider>{children}</ConfirmProvider>\n      </ToastProvider>\n    </ForgeKCProvider>\n  );\n}"
    },
    {
      id: 'pitfalls',
      title: 'Pitfalls this setup avoids',
      bullets: [
        'Importing @forgekc/styles before the app stylesheet keeps the cascade predictable; the demo rules in globals.css only consume the generated custom properties.',
        'ThemeScript must sit in <head>, before any content, and the provider must use the same cookie and attribute names. Both sides default to fkc-mode and data-mode.',
        'The provider belongs in a use client file. Putting hooks in the layout would turn the whole document into a client component.',
        'suppressHydrationWarning is needed only on <html>; the script writes the attribute before hydration and the mismatch is intentional.',
        'Toasts, dialogs and confirms render through Portal, which mounts after the effect runs, so they are absent from the server HTML by design.',
        'The demo builds the four shared packages before next dev. Skipping that step is the usual cause of a missing module or a type error from a stale dist.'
      ]
    },
    {
      id: 'run-and-check',
      title: 'Run and check the app',
      body: 'From the repository root, pnpm dev builds the shared packages and starts the demo on http://localhost:3000. Type checking the app is a separate filter, and pnpm build:e2e builds both Next applications before Playwright runs.',
      code: 'pnpm dev\npnpm --filter @forgekc/demo-next typecheck\npnpm build:e2e'
    }
  ]
};
