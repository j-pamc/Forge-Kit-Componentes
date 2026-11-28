# Spec: Breadcrumb

- Tier: A (Núcleo) · configKey: `components.defaults.Breadcrumb`
- Spec source: APG Breadcrumb pattern
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Breadcrumb/component.json`

## 1. Purpose

Location trail built from explicit items or from a pathname, with automatic collapsing (`maxItems`) and an expand affordance. Pathname mode absorbs the AutoBreadcrumb behaviour; AutoBreadcrumb is now a deprecated wrapper around this component.

## 2. Structure DOM

```html
<nav class="fkc-breadcrumb" aria-label="Breadcrumb">          <!-- breadcrumb.label -->
  <ol class="fkc-breadcrumb__list">
    <li class="fkc-breadcrumb__item" data-fkc-parent>
      <a class="fkc-breadcrumb__link" href="/"><span class="fkc-breadcrumb__label">Home</span></a>
      <span class="fkc-breadcrumb__separator" aria-hidden="true"><svg class="fkc-icon fkc-icon--directional">…</svg></span>
    </li>
    <li class="fkc-breadcrumb__item">                          <!-- collapsed middle -->
      <button class="fkc-breadcrumb__expand" aria-expanded="false" aria-label="Show path">…</button> <!-- breadcrumb.expand / breadcrumb.collapse -->
      <span class="fkc-breadcrumb__separator" aria-hidden="true"><svg class="fkc-icon fkc-icon--directional">…</svg></span>
    </li>
    <li class="fkc-breadcrumb__item" data-fkc-mobile>
      <a class="fkc-breadcrumb__link" href="/settings"><span class="fkc-breadcrumb__label">Settings</span></a>
      <span class="fkc-breadcrumb__separator" aria-hidden="true"><svg class="fkc-icon fkc-icon--directional">…</svg></span>
    </li>
    <li class="fkc-breadcrumb__item">                          <!-- current page, never a control -->
      <span class="fkc-breadcrumb__text" aria-current="page"><span class="fkc-breadcrumb__label">Profile</span></span>
    </li>
  </ol>
</nav>
```

Parts: `root`, `list`, `item`, `link`, `label`, `text`, `separator`, `expand`, `parent-icon`.
Attributes: `data-fkc-collapsed` (on the root while collapsed), `data-fkc-expanded` (while expanded for the fade), `data-fkc-parent` / `data-fkc-mobile` (mobile shortcut).

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| items | `{ label: ReactNode; href?: string; onClick?: () => void }[]` | — | explicit trail; use instead of `pathname` |
| pathname | string | — | current path; query/hash ignored, `//` collapsed, trailing slash trimmed |
| routes | `BreadcrumbRoute[] \| Record<string, string \| { label, href? }> \| (path, segment, index) => value` | — | labels for pathname mode: explicit routes, path/segment map, or resolver |
| homeLabel | string | `breadcrumb.home` | first crumb in pathname mode; wins over a route for `/` |
| maxItems | number | `4` | collapse when there are more items than this (0 = never) |
| separator | ReactNode | directional `chevron-right` icon | drawn between items; any node is accepted |
| label | string | `breadcrumb.label` | accessible name of the nav |
| linkComponent | ElementType | `'a'` | host router link for every non-current crumb |
| className | string | — | extra class on the root element |

`BreadcrumbRoute` is `{ path: string; label: string; href?: string }`; a route for `/` can override the root label and href. A label map accepts absolute paths (`/docs`) or bare segments (`docs`).

## 4. Behaviour (testable rules)

1. **`nav` + `aria-label`** (`breadcrumb.label`) and an ordered list — hierarchy is semantic, not visual.
2. **Either source:** `items` renders the supplied trail; `pathname` builds it exactly as AutoBreadcrumb did (root at `/`, cumulative segments, route labels, humanised unknown segments, invalid percent escapes repaired, no raw slugs or `%` shown). The **last crumb is always the current page**: it renders as `span.fkc-breadcrumb__text[aria-current="page"]` and is never a link or a button, even when `href` or `onClick` is supplied (T1297). Every other crumb is an `<a>` when `href` is given, a `<button>` when `onClick` is given, and static text when neither is given.
3. **Collapse:** with `maxItems > 0` (default 4) and more items, show the **first**, the **“…” expand control**, and the **last two of the remaining items** (A22's automatic breadcrumb; the first item is never repeated); the middle is replaced by the control (`aria-expanded`, named `breadcrumb.expand` / `breadcrumb.collapse`). Expanding reveals everything (`data-fkc-collapsed` removed, `data-fkc-expanded` added) and the control is then named `breadcrumb.collapse`. A change to the number of items, or to whether the trail can collapse, starts the trail collapsed again.
4. **Separators** are decorative (`aria-hidden`), rendered between items (never after the last). The default is a directional `chevron-right` icon; the `separator` prop still accepts any node.
5. **Expansion motion:** expanding fades the trail in with a short duration and easing from tokens; `prefers-reduced-motion: reduce` removes the animation.
6. **Mobile:** when the component container is narrower than `28rem`, only the parent crumb is shown, as one `‹ Parent` link (directional `chevron-left`); the rest of the trail and the expand control are hidden. On a single-crumb trail the current crumb stays visible.
7. **No loose strings** beyond the message keys and the consumer's labels; the first crumb label defaults to `breadcrumb.home`, never a hard-coded `Home`.
8. **Direction:** separator and parent chevrons mirror under `[dir="rtl"]`.
9. **One row, ellipsised:** the trail never stacks; the list scrolls horizontally on overflow, and a crumb caps its width with `--fkc-breadcrumb-link-max`, ellipsising in its label container and exposing a string label through `title`.

## 4.1 Responsive behaviour (RS1)

The nav declares an inline-size container and measures it, so the compact form follows the space
available to the trail rather than the viewport.

- **Wide (≥28rem):** the trail follows `maxItems` (first + ellipsis + last two while collapsed).
- **Narrow (<28rem):** only the **first** crumb, the ellipsis button and the **last** crumb remain,
  regardless of `maxItems`. The ellipsis is a real button with `aria-expanded`, `aria-haspopup="menu"`
  and `aria-controls`; opening it shows a `role="menu"` of `role="menuitem"` entries for every
  hidden middle crumb. Escape closes the menu and returns focus to the ellipsis.
  `data-fkc-narrow` exposes the state; the last crumb is still current-page text, never a link.
- Long string labels keep their full text in `title` while the label element ellipsises, at every
  width and inside the hidden-items menu.

## 5. A11y

- Landmark navigation with a name; `aria-current="page"` marks the current crumb, which is text rather than a link.
- The expand control is a real button whose name follows its action (`aria-expanded`) and whose visual mark is an ellipsis.
- Collapsed content is not in the accessibility tree while collapsed (the middle links are not rendered at all).
- A crumb with no action is text, not a focusable control; a truncated string label keeps its full text in `title` and in its accessible name.
- Focus stays visible in forced-colors mode through an outline built from the stroke token.
- The narrow-container parent shortcut is a normal link with a decorative directional chevron; reduced motion is respected.

## 6. Required tests

nav + label; aria-current on the non-link last crumb; anchor vs button vs text items; pathname trail (routes, cumulative hrefs, humanisation, normalisation, invalid escapes, non-ASCII); label map and resolver; homeLabel prop and `breadcrumb.home` default; collapse at maxItems and at the default 4 (first + expand + last two, no middle links, no repeated first item); expand reveals all with aria-expanded and data-fkc-expanded; expanded name and separator direction; reset when the trail changes; default chevron separator and custom separator; fade tokens and reduced motion; mobile parent rule; item cap and focus ring from tokens; the trail scrolls on one row.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG breadcrumb pattern description",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/"],
  "assistedBy": null
}
```
