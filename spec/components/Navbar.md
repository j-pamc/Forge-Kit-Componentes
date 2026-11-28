# Spec: Navbar

- Tier: A (Núcleo) · configKey: `components.defaults.Navbar`
- Spec source: W3C ARIA APG Disclosure Navigation — no third-party code
- Status: approved for implementation (2026-11-10)
- Contract: `packages/react/src/Navbar/component.json`
- Composes: Drawer (mobile menu), Icon

## 1. Purpose

The top navigation bar: a brand, primary links (one disclosure level), actions and a responsive menu that becomes a Drawer below 48rem. It is a `<header>` with a named `<nav>` and never duplicates the page's main landmark.

## 2. Structure DOM

```html
<header class="fkc-navbar" data-fkc-variant="default">
  <div class="fkc-navbar__inner">
    <a class="fkc-navbar__brand" href="/">ForgeKC</a>
    <nav class="fkc-navbar__nav" aria-label="Main navigation">
      <ul class="fkc-navbar__list">
        <li><a class="fkc-navbar__link" aria-current="page" href="/">Home</a></li>
        <li><a class="fkc-navbar__link" href="/docs">Docs</a></li>
      </ul>
    </nav>
    <div class="fkc-navbar__actions">…</div>
    <button class="fkc-navbar__menu" aria-expanded="false">Menu</button>
  </div>
</header>
<dialog class="fkc-drawer">…mobile copy of the links…</dialog>
```

Items with `children` render a native `<details class="fkc-navbar__disclosure">` + `<summary>` + nested list (one level).

Parts: `root`, `inner`, `brand`, `nav`, `list`, `link`, `disclosure`, `submenu`, `actions`, `menu`.
Attributes: `data-fkc-variant`, `data-fkc-sticky`, `aria-current="page"`.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| brand | ReactNode | — | rendered as a link |
| brandHref | string | `'/'` | brand target |
| items | `NavbarItem[]` | `[]` | `{ id, label, href?, onSelect?, current?, children? }` |
| actions | ReactNode | — | right-side actions |
| variant | `'default' \| 'transparent' \| 'floating'` | `'default'` | visual surface |
| sticky | boolean | false | pins the bar to the top |
| menuLabel | string | context `navbar.menu` | mobile menu button |
| navLabel | string | context `navbar.label` | `<nav>` accessible name |
| linkComponent | ElementType | `'a'` | host router link (for example Next `Link`) used for the brand and href items |
| className | string | — | root |

## 4. Behaviour (testable rules)

1. **Landmarks:** one `<header>` and one named `<nav>` when items exist; no `<main>`.
2. **Items:** `href` renders a link through `linkComponent` (anchor by default), `onSelect` renders a button; only the item marked `current` gets `aria-current="page"`.
3. **Disclosure:** items with `children` render `<details>`/`<summary>` with the nested links; keyboard and Escape are the native details behaviour; only one level is rendered.
4. **Mobile:** below 48rem the inline nav is visually hidden and the Menu button opens a Drawer containing the same links, named by `navLabel`; choosing an item closes the Drawer.
5. **Brand/actions:** the brand is the first link in the bar and actions come after the nav; both are optional.
6. **Variants:** `transparent` and `floating` only change the surface/shadow tokens, never semantics; `sticky` pins the header without covering skip links.
7. **No hidden controls:** the Menu button exists only below 48rem visually but stays keyboard reachable when present; the Drawer is closed by default and returns focus to the trigger.
8. The disclosure summary shows the focus ring and the bar keeps a boundary in forced-colors mode.

## 4.1 Responsive behaviour (RS1)

The bar owns a `fkc-navbar` inline-size container, so it reacts to the space it is given (a page
header, a card, a drawer), not only to the viewport. The page-level mobile breakpoint stays at
`48rem` for the native viewport query.

- **Mobile (<48rem):** brand plus a Menu button; the button opens the Drawer with the same links
  **and the actions**. The inline nav/actions are hidden by a container query; the trigger keeps
  `aria-expanded`.
- **Tablet (48–64rem):** links are measured with `ResizeObserver`; the ones that do not fit move to
  a More button with `aria-haspopup="menu"`, `aria-expanded` and a `role="menu"` list of
  `role="menuitem"` links. Escape closes it and returns focus to the trigger.
- **Desktop (≥64rem):** every link that fits stays inline; action labels marked with
  `.fkc-navbar__action-text` or `data-fkc-action-label` collapse to their icon below 64rem first.
- The wide form stays the single inline copy of the links; the drawer copy is mounted only below
  the breakpoint.

## 5. A11y

- `<header>` + `<nav aria-label>` landmarks; the current page is exposed with `aria-current="page"`.
- The disclosure is native `<details>`/`<summary>`, so Enter/Space, focus order and expanded state come from the platform.
- The mobile Drawer uses the native dialog frame and the P2 layer stack; focus returns to the Menu button.
- No navigation is hover-only; every item is a real link/button with a visible focus style.

## 6. Required tests

Brand link; nav name; current item; onSelect item; one-level disclosure; mobile menu opens/closes the Drawer and closes on selection; variant/sticky attributes; actions slot; missing brand/items.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-10",
  "declaration": "No third-party source code consulted or copied; implemented from the APG disclosure navigation pattern and native HTML.",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/"
  ],
  "assistedBy": null
}
```
