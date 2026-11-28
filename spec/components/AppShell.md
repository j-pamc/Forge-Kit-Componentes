# Spec: AppShell

- Tier: A (Núcleo) · configKey: `components.defaults.AppShell`
- Spec source: WHATWG landmarks — no third-party code
- Status: approved for implementation (2026-11-10)
- Contract: `packages/react/src/AppShell/component.json`
- Composes: Stack/Grid/Container (T8.1) are optional children; no primitive required

## 1. Purpose

The page frame: one full-viewport grid with the header, an optional sidebar and footer, and a `<main>` landmark. It owns the skip links so keyboard users can jump straight to the content, and it never traps or hides focus.

## 2. Structure DOM

```html
<div class="fkc-app-shell">
  <a class="fkc-app-shell__skip" href="#main">Skip to content</a>
  <div class="fkc-app-shell__header">
    <!-- the navbar owns the banner landmark -->
    …
  </div>
  <div class="fkc-app-shell__body">
    <aside class="fkc-app-shell__sidebar" aria-label="Sidebar">…</aside>
    <main id="main" class="fkc-app-shell__main">…</main>
    <aside class="fkc-app-shell__aside" aria-label="Related content">…</aside>
  </div>
  <footer class="fkc-app-shell__footer">…</footer>
</div>
```

Parts: `root`, `skip`, `header`, `body`, `sidebar`, `main`, `aside`, `footer`.
Attributes: `data-fkc-sidebar`, `data-fkc-aside`, `data-fkc-sticky` on the shell when the matching slot exists.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| header | ReactNode | — | rendered in a `<header>` landmark |
| sidebar | ReactNode | — | rendered in an `<aside>`; the body becomes two columns at ≥48rem |
| footer | ReactNode | — | rendered in a `<footer>` |
| children | ReactNode | — | the main content |
| mainId | string | `'main'` | id of `<main>`; skip links target it |
| skipLinks | `{ href: string; label: string }[]` | `[{ href: '#main', label: appShell.skipToContent }]` | empty array hides them |
| stickyHeader | boolean | false | the header row sticks to the top while the page scrolls |
| className | string | — | root (on top of `fkc-app-shell`) |

## 4. Behaviour (testable rules)

1. **Frame:** the root is a `100dvh` grid with `grid-template-rows: auto 1fr auto`; the body is the only flexible row.
2. **Landmarks:** header/sidebar/aside/footer render their native landmark elements only when a node is provided; a `navbar` supplies the banner and is never nested in another `<header>`, while a `header` without a navbar renders inside one; `<main>` always renders with `id={mainId}`.
3. **Skip links:** rendered first in DOM order; the default label comes from `appShell.skipToContent` and targets `#main`; custom links replace the default and an empty array hides them.
4. **Focus not hidden:** the skip links are off-screen until focused, then become a fixed, high-contrast control above the frame; the shell never applies `overflow: hidden` to the main area, so the focused target keeps a visible focus ring. `stickyHeader` only pins the header row and never covers the skip link.
5. **Sidebar:** with a sidebar the body uses a two-column grid at ≥48rem (token width `--fkc-app-shell-sidebar-w`) and stacks sidebar above main below it; without one it is a single column.
6. **No extra semantics:** the shell adds no roles beyond the native landmarks and does not reorder the DOM.
7. **Aside:** with an aside the body adds a column at ≥64rem (token width `--fkc-app-shell-aside-w`) and stacks it below main below that breakpoint.
8. **Named complementary regions:** each sidebar and aside `<aside>` takes its accessible name from `appShell.sidebarLabel` and `appShell.asideLabel`, so the two complementary landmarks are announced distinctly.
9. **Root attributes:** native HTML attributes (`dir`, `lang`, `id`, `data-*`, `aria-*`) are forwarded to the root, and `className` composes with `fkc-app-shell`.

## 4.1 Responsive behaviour (RS1)

The shell is the page frame, so it uses **viewport media queries** with the breakpoint tokens
(`48rem` = `--fkc-size-768`, `64rem` = `--fkc-size-1024`, `90rem` = 1440px).

- **Mobile (<48rem):** the top bar hosts a toggle with `aria-expanded` and `aria-controls`; the
  sidebar is a native `<dialog>` drawer (`side="start"`) with a focus trap and Escape to close.
  Focus returns to the toggle. The inline complementary region is not duplicated.
- **Tablet (48–64rem):** the sidebar is an icon rail (`--fkc-size-64`) that grows to its full token
  width on hover or `:focus-within`; the host `Sidebar` toggle can also expand it.
- **Desktop (64–90rem):** the full sidebar sits in its own grid column beside main; the aside gets
  its own column at ≥64rem.
- **Wide (>90rem / 1440px):** main is capped at `--fkc-app-shell-content-max` and centred, with the
  optional right aside beside it.
- The header stays sticky in the default/scroll layout; main keeps document scrolling. The saved
  scroll offset of each route is restored on navigation and on `popstate`, including back/forward.

## 5. A11y

- One `<main>`, one `<header>`, one `<footer>`, and one named complementary `<aside>` per sidebar or aside slot when used.
- The first tab stop is the skip link; activating it moves focus into `<main>` (or the element with the custom href), which keeps a visible focus ring.
- The focused skip link is never clipped: `position: fixed` with a visible focus ring and high z-index. Reduced motion removes any transition. Forced colours keep the panel borders and the focus rings visible.
- Sidebar/main order follows the DOM in both LTR and RTL; only logical properties are used.

## 6. Required tests

Header/sidebar/main/footer landmarks; optional landmarks omitted; main id/mainId; default skip link first in DOM with href `#main`; custom and hidden skip links; focus reaches the skip link; root/body classes; sidebar and aside data attributes; the navbar banner is never nested in another header; named complementary landmarks; native attributes forwarded to the root; main focus ring; tokenized panel borders and forced-colours rules.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-10",
  "declaration": "No third-party source code consulted or copied; implemented from native HTML landmarks and the project's own layout specs.",
  "referencesConsulted": [
    "https://html.spec.whatwg.org/multipage/sections.html",
    "https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/"
  ],
  "assistedBy": null
}
```
