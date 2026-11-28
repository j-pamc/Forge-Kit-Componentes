import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'customize-options',
  title: 'Options',
  intro:
    'ForgeKCProvider takes the theme mode, the texts, the locale, the configuration, the icon map and the children. This page lists every prop with its default, the text precedence order, the bundled language packs and the way to register extra icons.',
  sections: [
    {
      id: 'provider-props',
      title: 'Provider props',
      body: 'ForgeKCProvider in packages/react/src/context.tsx is the only options entry point in React. Every prop is optional, so <ForgeKCProvider> with no props is valid. The provider stores the values in a context, attaches the shortcut engine to window and writes the theme when manageTheme is true.',
      bullets: [
        'mode: light, dark or system. Default system.',
        'config: a plain record, passed through untouched except for the shortcuts key, which builds the shortcut engine.',
        'manageTheme: default true. Set it to false when the application owns the theme.',
        'locale: a language tag such as pt-AO, fr or es; it selects a bundled message pack.',
        'texts: overrides keyed namespace.key; they are merged over the language pack.',
        'icons: extra icon definitions by name, each one SVG path data for a 24x24 box.',
        'children: rendered inside the context provider.'
      ],
      code: "import { ForgeKCProvider } from '@forgekc/react';\n\n<ForgeKCProvider\n  mode=\"dark\"\n  manageTheme={true}\n  locale=\"pt-AO\"\n  texts={{ 'toast.region': 'Notificações' }}\n  config={{ shortcuts: { profile: 'power-user' } }}\n  icons={{ spark: { d: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z' } }}\n>\n  <App />\n</ForgeKCProvider>"
    },
    {
      id: 'theme-mode',
      title: 'Theme mode and manageTheme',
      body: 'In an effect the provider resolves system with window.matchMedia("(prefers-color-scheme: dark)") and sets data-mode on document.documentElement to light or dark. It also writes the cookie fkc-mode=<resolved>; path=/; max-age=31536000; samesite=lax. With manageTheme set to false both writes are skipped, which is the option for an application that already controls the attribute and the cookie. The effect depends only on mode and manageTheme and runs after mount, so it does not prevent a first-paint flash on its own; the site covers the pre-paint script separately.',
      bullets: [
        'mode="system" resolves once per effect run from prefers-color-scheme; it does not subscribe to later system changes.',
        'manageTheme={false} leaves data-mode and the fkc-mode cookie exactly as the application set them.',
        'The provider never removes the attributes on unmount.'
      ],
      code: "<ForgeKCProvider mode=\"light\" manageTheme={false}>\n  <App />\n</ForgeKCProvider>"
    },
    {
      id: 'texts-and-precedence',
      title: 'Texts and the precedence order',
      body: 'A component resolves each text in four layers, from highest to lowest: the texts prop of that component instance, the ForgeKCProvider texts prop, the language pack selected by the provider locale, and the English registry in @forgekc/core. The provider merges the pack and the texts prop into one object, with the texts winning, and components then read one key. The English registry lives in packages/core/src/messages.ts and is read with messagesFor(namespace); packages/react/src/Button.tsx shows the chain for button.loading.',
      bullets: [
        'Keys are namespace.key, for example button.loading, toast.region or table.empty.',
        'The English registry is always the last layer, so a missing key in a pack can fall back to English only if the pack itself is incomplete; a bundled pack is complete.',
        'Set texts on the provider for the whole app, or on a component to change one instance.'
      ],
      code: "<ForgeKCProvider locale=\"es\" texts={{ 'table.empty': 'Sin datos' }}>\n  <DataTable\n    texts={{ 'table.empty': 'No hay registros' }}\n    data={rows}\n  />\n</ForgeKCProvider>"
    },
    {
      id: 'language-packs',
      title: 'Bundled language packs',
      body: 'packages/core/src/locales/index.ts bundles three packs: pt-AO, fr and es. messagesForLocale ignores case and falls back to the base language, so fr-CA gets fr and pt gets pt-AO. English and any unknown tag return undefined, and the English registry applies. There is no English pack because the registry is English.',
      bullets: [
        'Type PackLocale is the union pt-AO, fr and es; each pack satisfies Record<MessageKey, string>, so it must cover every key.',
        'A locale not in the three packs is not an error: the page renders the English registry.',
        'The provider has no runtime locale switch; change the locale prop to change the pack.'
      ],
      code: "<ForgeKCProvider locale=\"fr-CA\">\n  {/* resolves to the fr pack */}\n  <App />\n</ForgeKCProvider>"
    },
    {
      id: 'config-shortcuts',
      title: 'config.shortcuts',
      body: 'The provider reads only the shortcuts key of config, through shortcutOptions in packages/react/src/context.tsx. Unknown values are ignored instead of rejected. The engine receives the default reserved key list plus the values below.',
      bullets: [
        'profile: minimal (the engine default) or power-user.',
        'conflictStrategy: error, last-wins or first-wins. error (the default) throws when a registration collides in the same scope.',
        'sequenceTimeoutMs: a number; anything else is ignored.',
        'disabled: an array; only string ids are kept.',
        'overrides: a map from shortcut id to an array of key strings.',
        'The provider does not read error-in-dev or persistUserRemap today; the accepted conflictStrategy values are error, last-wins and first-wins.'
      ],
      code: "<ForgeKCProvider\n  config={{\n    shortcuts: {\n      profile: 'power-user',\n      conflictStrategy: 'last-wins',\n      sequenceTimeoutMs: 1000,\n      disabled: ['command.open'],\n      overrides: { 'command.open': ['Mod+K'] }\n    }\n  }}\n>\n  <App />\n</ForgeKCProvider>"
    },
    {
      id: 'icons',
      title: 'Registering extra icons',
      body: 'The icons prop maps a name to { d } path data. Icon in packages/react/src/Icon.tsx looks the name up in the provider map first and then in the core set from @forgekc/core, so a registered name can also replace a core icon. An unknown name logs an error in development and renders nothing. Every icon uses a 24x24 viewBox, fill none, stroke currentColor and round caps and joins; strokeWidth defaults to 1.75.',
      bullets: [
        'Give a meaningful icon a label, which becomes role="img" and aria-label; without a label the icon is aria-hidden.',
        'Use directional for an icon that should flip horizontally under [dir="rtl"].',
        'The provider type is Record<string, { readonly d: string }>; the map is read from context on every render.'
      ],
      code: "import { ForgeKCProvider, Icon, Button } from '@forgekc/react';\n\n<ForgeKCProvider\n  icons={{ spark: { d: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z' } }}\n>\n  <Button icon={<Icon name=\"spark\" />}>New</Button>\n</ForgeKCProvider>"
    }
  ]
};
