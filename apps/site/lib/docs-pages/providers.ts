import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'providers',
  title: 'Providers and utilities',
  intro:
    'Most applications need one provider at the root and nothing else. The other providers and utilities are opt-in: add the one that matches the job. This page explains what each one does, when it is needed, the smallest setup, and what changes when it is missing.',
  sections: [
    {
      id: 'tree',
      title: 'The recommended tree',
      body: 'Read the tree from the outside in: ForgeKCProvider > ToastProvider > ConfirmProvider > DialogProvider > app. Each provider adds one capability, and every component below it can use that capability. Only ForgeKCProvider is required; the three hosts are added when the app uses toasts, confirmations or dialogs opened from code. ThemeScript is not a provider: it is one inline script in the document head.',
      bullets: [
        'ForgeKCProvider: theme mode, locale, texts, icons, component defaults and the shortcut engine.',
        'ToastProvider: useToast() and the toast region.',
        'ConfirmProvider: useConfirm(), a promise that resolves to true or false.',
        'DialogProvider: useDialog(), for dialogs opened from a handler or a service.',
        'Your app sits inside all of them; no other provider is required.'
      ],
      code: `<ForgeKCProvider>
  <ToastProvider>
    <ConfirmProvider>
      <DialogProvider>
        <App />
      </DialogProvider>
    </ConfirmProvider>
  </ToastProvider>
</ForgeKCProvider>`
    },
    {
      id: 'forgekc-provider',
      title: 'ForgeKCProvider',
      body: 'ForgeKCProvider is the root provider: it supplies the theme mode, locale, texts, icons, component defaults and the shortcut engine to every component below it.',
      bullets: [
        'When you need it: always, once, near the root of the application.',
        'The locale selects a bundled message pack, texts override the pack key by key, and icons extend the core set by name.',
        'The config is read by components through useDefaults, so components.defaults.<Name> is the first value of every prop the caller leaves undefined. The shortcuts key builds and attaches the shortcut engine.',
        'Without it: components fall back to English text, the core icons, no config defaults and no shortcut engine; mode is never written to the document, so theme switching through mode does nothing.',
        'Advanced, for apps that ship one language and want the smallest bundle: ForgeKCProvider includes every message pack. Provide ForgeKCContext yourself with only your pack and render TooltipLayer once, as this site does.'
      ],
      code: `<ForgeKCProvider
  mode="system"
  locale="pt-AO"
  texts={{ 'button.loading': 'A guardar…' }}
  icons={{ rocket: { d: 'M12 2…' } }}
  config={{ components: { defaults: { Button: { size: 'sm' } } } }}
>
  <App />
</ForgeKCProvider>`
    },
    {
      id: 'theme-script',
      title: 'ThemeScript',
      body: 'ThemeScript is an inline script that reads the theme cookie and writes data-mode on the html element before the first paint, so a returning visitor never sees the wrong theme for a frame.',
      bullets: [
        'When you need it: whenever the app remembers light or dark and the first paint matters. It is the pair of ForgeKCProvider mode, which can only write the attribute after mount.',
        'Next.js App Router: render <ThemeScript /> inside <head> in the root layout, before the stylesheet.',
        'Vite: put the output of themeInitScript() in the <head> of index.html, before the module script. Rendering the component from React is too late for the first paint.',
        'Options: cookieName (fkc-mode), attribute (data-mode) and defaultMode (system); an invalid option throws instead of writing an unsafe string. The nonce prop is for a CSP.',
        'Without it: ForgeKCProvider writes data-mode after mount, so a dark-theme visitor can see a light page for the first frame.'
      ],
      code: `// Next.js: app/layout.tsx
import { ThemeScript } from '@forgekc/react';

<head>
  <ThemeScript defaultMode="system" />
</head>

// Vite: index.html, before the module script
<script>/* paste themeInitScript() here */</script>`
    },
    {
      id: 'toast-provider',
      title: 'ToastProvider and useToast',
      body: 'ToastProvider hosts the toast region and provides useToast(), the push API for success, error, warning, info, loading and promise toasts.',
      bullets: [
        'When you need it: when a screen confirms an action, reports a background failure or offers an undo. One provider serves the whole app.',
        'useToast() returns success, error, warning, info, loading, promise, show and dismiss; error and loading toasts stay until they are dismissed, and hovering or focusing the region pauses the timers.',
        'The region is rendered in a Portal, has a position (bottom-right by default), a maxVisible count (3) and an F8 shortcut that moves focus to it.',
        'Without it: useToast() logs a development error and returns an inert API, so every toast call is a no-op.'
      ],
      code: `<ToastProvider position="bottom-right">
  <App />
</ToastProvider>

function SaveButton() {
  const toast = useToast();
  return <Button onClick={() => toast.success('Saved')}>Save</Button>;
}`
    },
    {
      id: 'confirm-provider',
      title: 'ConfirmProvider and useConfirm',
      body: 'ConfirmProvider hosts one alert dialog and provides useConfirm(), a function that opens the dialog and resolves to true on confirm or false on cancel, Escape and unmount.',
      bullets: [
        'When you need it: a destructive action started from code where the answer must be awaited before continuing.',
        'Options: title, message, confirmLabel, cancelLabel and tone (danger by default). Calls made while a prompt is open wait in a queue.',
        'Without it: useConfirm() logs a development error and returns a function that resolves false, so the guarded action never runs.'
      ],
      code: `const confirm = useConfirm();

if (
  await confirm({
    title: 'Delete project?',
    message: 'This cannot be undone.',
    tone: 'danger'
  })
) {
  remove();
}`
    },
    {
      id: 'dialog-provider',
      title: 'DialogProvider and useDialog',
      body: 'DialogProvider hosts dialogs opened imperatively and provides useDialog(), whose open() resolves with the value passed to close().',
      bullets: [
        'When you need it: a dialog opened from a handler, a menu item or a shared service without keeping open state in every caller.',
        'open() accepts title, size, dirty, scrollBehavior, content and footer; content and footer may be functions that receive close(result). Focus returns to the opener when the dialog closes.',
        'Without it: useDialog() logs a development error and open() resolves undefined without showing anything.'
      ],
      code: `const dialog = useDialog();

const name = await dialog.open<string>({
  title: 'Rename project',
  content: ({ close }) => <RenameForm onDone={(value) => close(value)} />
});`
    },
    {
      id: 'focus-scope',
      title: 'FocusScope',
      body: 'FocusScope moves focus into a region when it mounts, keeps Tab inside it when trap is on, and returns focus to the previous element when it unmounts.',
      bullets: [
        'When you need it: a custom overlay, menu or panel that does not already use Dialog, or any region that must keep keyboard focus.',
        'Props: autoFocus (true), restoreFocus (true), trap (false) and initialFocus. Focus returns only when focus really entered the scope.',
        'Without it: focus stays on the page behind the surface, Tab can leave it, and closing it can leave focus on the body instead of the trigger. Dialog already handles this, so do not nest another scope inside it.'
      ],
      code: `<FocusScope trap autoFocus>
  <button id="first">First</button>
  <button>Last</button>
</FocusScope>`
    },
    {
      id: 'portal',
      title: 'Portal',
      body: 'Portal renders its children into document.body, or into the container you pass, after mount; it also carries the text direction of the origin.',
      bullets: [
        'When you need it: an overlay, popover or toast region that would be clipped by an ancestor with overflow hidden or a transform, or that must sit above the page.',
        'It renders only a hidden anchor on the server and on the first hydration pass, so it is safe in SSR. A disconnected container falls back to body.',
        'Without it: the content stays inside the ancestor, where overflow, z-index and stacking contexts can clip or hide it.'
      ],
      code: `<Portal>
  <div className="popover">…</div>
</Portal>`
    },
    {
      id: 'live-region',
      title: 'LiveRegion',
      body: 'LiveRegion announces a short message to assistive technology as a polite status or an assertive alert, without moving focus.',
      bullets: [
        'When you need it: an async result, a changing count or a save confirmation that has no visible focus move. "3 results" is the usual example.',
        'Props: politeness (polite or assertive), message or children, busy for an update in progress, and visible to show the region on screen.',
        'Without it: the change is silent to screen-reader users unless they navigate to it.'
      ],
      code: `<LiveRegion message={message} politeness="polite" />

<LiveRegion politeness="assertive" visible>
  {error}
</LiveRegion>`
    },
    {
      id: 'skip-link',
      title: 'SkipLink',
      body: 'SkipLink is the first focusable element on the page: it jumps straight to the main landmark.',
      bullets: [
        'When you need it: every page with navigation before the main content. Place it first in the shell and give the main element the matching id.',
        'The label comes from the appShell.skipToContent text, or from the label prop; an empty label still falls back to "Skip to content".',
        'Without it: keyboard users tab through the header and the sidebar on every page before they reach the content.'
      ],
      code: `<SkipLink href="#main" />

<main id="main">…</main>`
    },
    {
      id: 'visually-hidden',
      title: 'VisuallyHidden',
      body: 'VisuallyHidden keeps its content in the accessibility tree while removing it from the visual layout.',
      bullets: [
        'When you need it: extra context for screen readers, such as the name of an icon-only button, a required marker or a heading that would clutter the design.',
        'The as prop picks the element; the default is span. Unlike display:none and visibility:hidden, it stays readable by assistive technology.',
        'Without it: the text is either visible and clutters the layout, or hidden with a technique that removes it from screen readers as well.'
      ],
      code: `<button type="button">
  <Icon name="search" aria-hidden="true" />
  <VisuallyHidden>Search</VisuallyHidden>
</button>`
    },
    {
      id: 'scrollspy',
      title: 'Scrollspy',
      body: 'Scrollspy is a navigation component with its own page in the Navigation group. See /docs/components/scrollspy for the guide, examples and API.'
    },
    {
      id: 'virtual-list',
      title: 'VirtualList',
      body: 'VirtualList renders only the rows in view from a long list, while keeping the scroll height and keyboard navigation correct.',
      bullets: [
        'When you need it: hundreds or thousands of rows with a fixed row height. For a short list or variable-height rows, render the list normally.',
        'Props: items, getKey, renderItem, itemHeight (40), height (320), overscan (6), label and onActiveChange. Arrow keys, PageUp, PageDown, Home and End move the active row.',
        'Each rendered row carries aria-setsize and aria-posinset, and the container keeps one tab stop with aria-activedescendant.',
        'Without it: every row is in the DOM, so the first render and scrolling get slower as the list grows.'
      ],
      code: `<VirtualList
  items={rows}
  getKey={(row) => row.id}
  renderItem={(row) => <span>{row.name}</span>}
  itemHeight={40}
  height={320}
/>`
    }
  ]
};
