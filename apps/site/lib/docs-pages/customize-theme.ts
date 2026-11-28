import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'customize-theme',
  title: 'Theme and color modes',
  intro:
    'Color mode and theme are two separate axes on the html element: data-mode picks light or dark, data-theme changes the surface treatment, and both combine. This page shows the attributes that exist today and how to override the semantic tokens for a custom theme.',
  sections: [
    {
      id: 'mode-axis',
      title: 'The data-mode axis',
      body: 'Mode is written as data-mode on <html> with one of light or dark. The stylesheet also sets color-scheme on the same selector, so native controls and scrollbars follow. With no attribute at all, the prefers-color-scheme: dark media query applies to :root, which is the system default. The dark block also matches a wrapper element with data-mode, so a scoped demo can render dark inside a light page.',
      code:
        '<html data-mode="dark">\n\n/* resolved by the stylesheet */\n:root, :root[data-mode="light"] { color-scheme: light; }\n:root[data-mode="dark"], [data-mode="dark"] { color-scheme: dark; }'
    },
    {
      id: 'no-flash',
      title: 'No flash of the wrong mode',
      body: 'A static export has no server to read the cookie, so the attribute must exist before the first paint, that is, in <head>. ThemeScript is a server-safe component that renders one inline script; it never touches the DOM on its own. The defaults are cookieName fkc-mode, attribute data-mode and defaultMode system. The cookie name must match /^[A-Za-z0-9_-]+$/, the attribute must match /^data-[a-z0-9-]+$/, and defaultMode must be system, light or dark, otherwise the function throws. Pass nonce when the app uses a Content-Security-Policy.',
      code:
        "import { ThemeScript } from '@forgekc/react';\n\n<head>\n  <ThemeScript nonce={nonce} />\n</head>\n\n// same script, without the component\nimport { themeInitScript } from '@forgekc/react';\nconst script = themeInitScript({ defaultMode: 'light' });"
    },
    {
      id: 'provider',
      title: 'The provider and manageTheme',
      body: 'ForgeKCProvider takes mode: system (default), light or dark. When manageTheme is true, an effect resolves system against prefers-color-scheme, writes data-mode on documentElement and writes the fkc-mode cookie with path=/, max-age=31536000 and samesite=lax. The cookie stores the resolved value (light or dark), not the string system. Set manageTheme to false when another part of the app owns the theme: the provider then leaves both data-mode and the fkc-mode cookie untouched.',
      code:
        "import { ForgeKCProvider } from '@forgekc/react';\n\n<ForgeKCProvider mode=\"system\">\n  <App />\n</ForgeKCProvider>\n\n// the app owns the theme\n<ForgeKCProvider manageTheme={false}>\n  <App />\n</ForgeKCProvider>"
    },
    {
      id: 'theme-axis',
      title: 'The data-theme axis',
      body: 'Themes are opt-in attributes, not modes, and combine freely with data-mode. No attribute means the default theme. glass uses translucent surfaces with a 16px backdrop blur on Dialog, Popover and DropdownMenu, with an opaque fallback when backdrop-filter is unsupported or prefers-reduced-transparency is reduce; the dark variant uses rgb(3 7 18 / .55). neu is experimental and demos only: it raises the radius scale and adds paired light and dark shadows, and it tends to fail edge contrast. Both are marked EXPERIMENTAL at the top of the stylesheet.',
      code:
        '<div data-theme="glass" data-mode="dark">\n  <!-- surfaces, dialogs and popovers get the blur -->\n</div>\n\n[data-theme="glass"] { --fkc-glass-blur: blur(16px); }\n[data-theme="neu"] { --fkc-radius-base: 1rem; }'
    },
    {
      id: 'high-contrast',
      title: 'High contrast',
      body: 'High contrast has its own token sets, highContrastLight and highContrastDark, emitted from packages/tokens/scripts/build.mjs. It is enabled by data-contrast="high" or the alias data-theme="high-contrast"; adding data-mode="dark" selects the dark set. When the visitor has prefers-contrast: more and no data-contrast attribute is present, the root receives the high-contrast set as a fallback. The 3px focus ring for both selectors lives in packages/styles/src/themes.css.',
      code:
        '<html data-contrast="high" data-mode="dark">\n\n[@media (prefers-contrast: more)]\n:root:not([data-contrast]) { /* highContrastLight tokens */ }\n\n[data-contrast="high"] :focus-visible {\n  outline: 3px solid var(--fkc-color-focus);\n  outline-offset: 2px;\n}'
    },
    {
      id: 'custom-theme',
      title: 'Add a custom theme by overriding semantic tokens',
      body: 'A theme is only a set of Tier 2 values. The recommended hook is the semantic layer: components read --fkc-color-*, --fkc-radius-* and the rest, so redefining those tokens under your own attribute re-skins every component without touching Tier 1 or component CSS. Your rule must stay outside the fkc.* layers, because unlayered CSS wins over every layered rule without !important. Define one block for light and a second one for the dark mode combination.',
      code:
        "/* unlayered: wins over @layer fkc.tokens */\n:root[data-theme=\"acme\"] {\n  --fkc-color-primary: var(--fkc-p-brand-500);\n  --fkc-color-on-primary: var(--fkc-p-neutral-0);\n  --fkc-color-surface: var(--fkc-p-neutral-50);\n  --fkc-radius-base: .25rem;\n}\n\n:root[data-theme=\"acme\"][data-mode=\"dark\"] {\n  --fkc-color-primary: var(--fkc-p-brand-300);\n  --fkc-color-on-primary: var(--fkc-p-neutral-950);\n  --fkc-color-surface: var(--fkc-p-neutral-950);\n}"
    },
    {
      id: 'limits',
      title: 'What is not built yet',
      body: 'The forgekc theme build command does not exist, so there is no CLI that generates a scale from a brand color. The maths and the contrast report are implemented in packages/tokens/scripts/theme.mjs and packages/tokens/scripts/pairs.mjs, and the canonical light, dark and high-contrast token sets are committed in packages/tokens/src/tokens.json. Until the command exists, a custom theme is written by hand as in the previous section, and the current token values are the source of truth.',
      bullets: [
        'Media queries: prefers-color-scheme drives system mode, prefers-contrast drives the high-contrast fallback, prefers-reduced-transparency makes glass opaque.',
        'The provider writes one attribute and one cookie; it does not toggle a theme or persist data-theme.',
        'No theme value is read from the config object today: mode is a prop.'
      ]
    }
  ]
};
