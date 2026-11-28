import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'javascript',
  title: 'React and JavaScript',
  intro:
    'The React package exposes one provider, four imperative hooks and a pre-paint theme script. This page covers the provider props, the hooks and their hosts, controlled and uncontrolled state, and what happens during server rendering.',
  sections: [
    {
      id: 'provider',
      title: 'ForgeKCProvider',
      body: 'The root provider from packages/react/src/context.tsx is a client component. It stores the theme mode, the validated config, the locale, the icon map and the merged texts, and it creates the shortcut engine. Navigation stays outside it: the provider never owns a router. Every prop is optional, and the defaults are mode "system" and manageTheme true.',
      bullets: [
        'mode: light, dark or system. "system" reads prefers-color-scheme.',
        'manageTheme: when true (default) the provider writes data-mode on <html> and the fkc-mode cookie with a one-year max-age. Set it to false when the application owns the theme.',
        'config: a plain record. The provider reads the shortcuts key (profile, conflictStrategy, sequenceTimeoutMs, disabled, overrides) and passes the rest through untouched.',
        'locale: a language tag such as pt-AO or es; the message pack falls back to English when the tag is unknown.',
        'icons: extra 24x24 SVG path data by name, looked up before the core icon set.',
        'texts: overrides by namespace.key. They beat the language pack, which beats the English defaults.'
      ],
      code: "import { ForgeKCProvider } from '@forgekc/react';\n\n<ForgeKCProvider\n  mode=\"dark\"\n  locale=\"pt-AO\"\n  texts={{ 'toast.region': 'Notificações' }}\n  config={{ shortcuts: { profile: 'power-user' } }}\n>\n  <App />\n</ForgeKCProvider>"
    },
    {
      id: 'toast-and-confirm',
      title: 'useToast and useConfirm',
      body: 'ToastProvider hosts the toast region in packages/react/src/Toast.tsx and ConfirmProvider hosts one confirmation dialog in packages/react/src/confirm.tsx. Both hooks log an error in development when the matching provider is missing, then fall back to a no-op, so a component never throws just because a provider was forgotten.',
      bullets: [
        'useToast returns show, the five variants (success, error, warning, info, loading), promise and dismiss. Each call returns an id; showing the same id again updates the toast in place and restarts its timer.',
        'Timing: five seconds by default, twelve with an action, and zero for error and loading, which stay until dismissed. duration overrides any of these; hover or focus pauses the countdown.',
        'ToastProvider props: position (default bottom-right), maxVisible (default 3), gap (default 8) and regionLabel. F8 focuses the region and Escape inside it dismisses everything.',
        'useConfirm returns a function that resolves true on confirm and false on cancel or Escape. tone defaults to danger; title, confirmLabel and cancelLabel are optional.'
      ],
      code: "const toast = useToast();\nconst confirm = useConfirm();\n\nconst id = toast.loading({ title: 'Saving project' });\nawait save();\ntoast.success({ id, title: 'Project saved' });\n\nif (await confirm({ title: 'Delete key?', message: 'This cannot be undone.' })) {\n  await remove();\n  toast.show({ variant: 'success', title: 'Key deleted' });\n}"
    },
    {
      id: 'use-dialog',
      title: 'useDialog',
      body: 'DialogProvider in packages/react/src/dialog-host.tsx keeps a stack of dialogs opened imperatively. open() returns a promise that settles when the dialog closes: with the value passed to close(result), or undefined when the user dismisses it. Content and footer may be functions that receive the same api, which is how a form resolves its own result.',
      bullets: [
        'Options: title, size, dirty, scrollBehavior, content and footer. size and scrollBehavior are the Dialog props of the same name.',
        'Without a DialogProvider, useDialog logs in development and returns an open that resolves undefined immediately.',
        'Each entry renders as a Dialog with open set, so the usual Escape and focus behaviour applies to the top of the stack.'
      ],
      code: "const dialog = useDialog();\n\nconst name = await dialog.open<string>({\n  title: 'Rename project',\n  content: ({ close }) => <RenameForm onSubmit={(value) => close(value)} />,\n  footer: ({ close }) => <Button onClick={() => close()}>Cancel</Button>\n});\n\nif (name) toast.success({ title: 'Renamed to ' + name });"
    },
    {
      id: 'use-shortcut',
      title: 'useShortcut',
      body: 'useShortcut registers a ShortcutRegistration with the engine created by ForgeKCProvider. The registration is spread from the latest render, so inline run and when callbacks stay current without re-registering. The effect re-registers only when the engine, the enabled flag or the fields listed below change; without a provider it does nothing silently.',
      bullets: [
        'Keys: id, keys (a string or a sequence array), run, scope (component, page or global), profile, when, allowInEditable, preventDefault and description.',
        'The second argument, enabled = true, is the switch to turn a registration off without unmounting the component.',
        'Re-registration tracks id, keys, scope, profile, allowInEditable, preventDefault and whether when exists, not the identity of run or when.',
        'useShortcutEngine returns the engine or null, and useForgeKC exposes the raw context value.'
      ],
      code: "import { useShortcut } from '@forgekc/react';\n\nuseShortcut({\n  id: 'project.save',\n  keys: 'mod+s',\n  scope: 'page',\n  description: 'Save project',\n  run: () => save()\n});"
    },
    {
      id: 'theme-script',
      title: 'ThemeScript and the first paint',
      body: 'The provider writes data-mode in an effect, which is too late for a static export: the browser would paint the default theme first. ThemeScript in packages/react/src/theme-script.tsx is a server-safe component that emits an inline script for <head>. It reads the cookie, resolves system to light or dark and writes one attribute before the body is parsed. themeInitScript returns the same source as a string when you need it outside React.',
      bullets: [
        'Options: cookieName (default fkc-mode), attribute (default data-mode), defaultMode (system, light or dark) and nonce for a CSP.',
        'Invalid option values throw at render time: cookie names must match ^[A-Za-z0-9_-]+$, attributes must start with data-, and the default must be one of the three modes.',
        'Place it in the document head, before any content. React effects and the ThemeScript inline script must agree on the cookie name and attribute, or the theme will change after hydration.'
      ],
      code: "import { ThemeScript } from '@forgekc/react';\n\n<html>\n  <head>\n    <ThemeScript nonce={cspNonce} defaultMode=\"system\" />\n  </head>\n  <body>{children}</body>\n</html>"
    },
    {
      id: 'controlled-uncontrolled',
      title: 'Controlled and uncontrolled components',
      body: 'Stateful components follow one rule: when the value prop is defined the component is controlled and renders it as given; otherwise it keeps its own state seeded from defaultValue. It calls onChange in both modes, so a controlled caller can ignore the callback and an uncontrolled caller can still observe changes. Accordion in packages/react/src/Accordion.tsx is a direct example: open is value ?? internal state, and the internal setter runs only when value is undefined.',
      bullets: [
        'Controlled pairs: value and onChange (Accordion, Tabs, Select editable mode), checked and onChange (Checkbox, Switch), open and onOpenChange (Dialog, Popover).',
        'Uncontrolled seeds: defaultValue, defaultValues, defaultChecked or defaultOpen, used once on mount and not read again.',
        'Do not switch a component between the two modes after mount: an undefined value hands control back to the last internal state.'
      ],
      code: "// uncontrolled: the accordion keeps its own open ids\n<Accordion items={items} defaultValue=\"shipping\" />\n\n// controlled: the application owns the open ids\nconst [open, setOpen] = useState<string[]>(['shipping']);\n<Accordion items={items} value={open} onChange={setOpen} />"
    },
    {
      id: 'server-rendering',
      title: 'Server rendering notes',
      body: 'The provider, the three hosts and the hooks are client modules. Portal in packages/react/src/Portal.tsx is written for SSR: on the server and during the first hydration pass it renders only a hidden span anchor, then mounts a real portal into document.body after the effect runs. The practical consequence is that every overlay (toasts, dialogs, confirm, popups) is absent from the server HTML and appears after mount. This is expected, not a bug, and it keeps hydration free of mismatches.',
      bullets: [
        'Do not measure or query overlay DOM during render; it does not exist until after mount.',
        'ThemeScript is the one part designed for the server. It never touches the DOM itself.',
        'A toast fired during render will not survive the first paint. Trigger it from an event or an effect.',
        'Render the provider in the root layout so the shortcut engine attaches once, and keep mode and manageTheme stable between server and client.'
      ],
      code: "// app/layout.tsx\n<ForgeKCProvider mode=\"system\" locale=\"en\">\n  <ToastProvider>\n    <DialogProvider>\n      <ConfirmProvider>{children}</ConfirmProvider>\n    </DialogProvider>\n  </ToastProvider>\n</ForgeKCProvider>"
    }
  ]
};
