import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'guide-vite',
  title: 'Vite guide',
  intro:
    'How to use ForgeKC in a Vite single-page app: one styles import, the provider at the root and an inline script that sets the theme before the first paint. The setup below was built with Vite 8.3.8 and React 19 against the local package builds and then opened in a browser to confirm that the button renders without console errors.',
  sections: [
    {
      id: 'what-was-tested',
      title: 'What was tested',
      body: 'Nothing is published to npm yet, so the check linked the built packages (@forgekc/react, core, behaviors, styles and tokens) into node_modules of a scratch Vite app and ran vite build, then vite preview. The build produced one CSS file and one JS chunk, and the page rendered a Button with no console errors. Vite needed no ForgeKC-specific plugin, alias or optimizeDeps entry. Dev mode (vite dev) was not exercised, so test it in your app.',
      code: "// the only config the check needed\nimport { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({ plugins: [react()] });"
    },
    {
      id: 'entry',
      title: 'The entry file',
      body: 'Import the styles once, before your own CSS, and wrap the app in ForgeKCProvider. The styles package exposes a single CSS bundle with the layers, tokens and reset, so no other stylesheet is required.',
      code: "import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport '@forgekc/styles';\nimport './app.css';\nimport { ForgeKCProvider } from '@forgekc/react';\nimport { App } from './App';\n\ncreateRoot(document.getElementById('root')!).render(\n  <StrictMode>\n    <ForgeKCProvider>\n      <App />\n    </ForgeKCProvider>\n  </StrictMode>\n);"
    },
    {
      id: 'theme-script',
      title: 'Set the theme before the first paint',
      body: 'A single-page app has no server to write the theme, and the provider only sets data-mode after React mounts, so a dark-mode visitor would see a light flash. Put the same script that ThemeScript emits in the head of index.html. It reads the fkc-mode cookie, falls back to the system preference and writes data-mode on <html>. The names must match the provider defaults (cookie fkc-mode, attribute data-mode).',
      code: "<!-- index.html, inside <head> -->\n<script>\n  (function(){try{\n    var m=document.cookie.match(/(?:^|; )fkc-mode=([^;]*)/);\n    var v=m?decodeURIComponent(m[1]):'system';\n    if(v!=='light'&&v!=='dark')v='system';\n    if(v==='system')v=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';\n    document.documentElement.setAttribute('data-mode',v);\n  }catch(e){}})();\n</script>"
    },
    {
      id: 'pitfalls',
      title: 'Pitfalls',
      bullets: [
        "Invalid hook call: two copies of React were bundled. This appeared in the check because the linked packages resolved their own React. Add resolve.dedupe: ['react', 'react-dom'] to the Vite config; a normal install with a single React does not need it.",
        'Import @forgekc/styles once, in the entry file. Importing it from a lazy route loads the layers late and causes a flash of unstyled content.',
        'Keep the inline theme script free of external files so it runs before the CSS; a strict Content Security Policy needs a nonce or a hash for it.',
        'Portals (Dialog, Toast, DropdownMenu) mount after the first render, so they do not exist in the initial HTML.'
      ]
    },
    {
      id: 'limits',
      title: 'Limits',
      body: 'The check used a client-only app: no server rendering, no Vite SSR and no vite dev run. It used the local builds, not a published package, so install steps follow the release. Only Chromium opened the page. For a server-rendered setup read the Next.js guide.'
    }
  ]
};
