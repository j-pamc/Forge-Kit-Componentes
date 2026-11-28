# Spec: Icon

- Tier: A (Núcleo) · configKey: `components.defaults.Icon`
- Spec source: file 05 A37; file 03 (icons embedded in `@forgekc/core`, drawn by us — T2.11, partial with the first set); WCAG for naming
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Icon/component.json`

## 1. Purpose

Renders an SVG icon from the project's own set (original simple geometry, 24×24 stroke style). **The bundled set is ours; tracing or converting external icons into it is forbidden** (legal/clean-room, section 10.4). Apps may instead register icons from any library (for example `lucide-react`) in the provider and use them by name.

## 2. Structure DOM

```html
<svg class="fkc-icon fkc-icon--directional" data-fkc-size="md" viewBox="0 0 24 24"
     fill="none" stroke="currentColor" stroke-width="1.75"
     role="img" aria-label="Close">        <!-- label present -->
  <path d="…" />                            <!-- decorative: aria-hidden on the svg instead -->
</svg>
```

A definition with `fill: true` paints instead of stroking the path:

```html
<svg class="fkc-icon" data-fkc-size="md" …>
  <path d="…" fill="currentColor" stroke="none" />
</svg>
```

A component entry from the provider is always wrapped in the size/accessibility element:

```html
<span class="fkc-icon" data-fkc-size="md" aria-hidden="true">
  <svg width="100%" height="100%" aria-hidden="true">…</svg>
</span>
```

Parts: `root`. Attributes: `data-fkc-size`.

## 3. Props

`name: IconName` (required) · `size?: 'sm' | 'md' | 'lg'` (md = 20px) · `strokeWidth?: number` (1.75) · `label?: string` (accessible name) · `directional?: boolean` (RTL-flippable glyph) · `className?` · `style?: CSSProperties` (root element) · `color?: string` (token name `--x`, `var(--x)` or any CSS colour, applied as `color` so `currentColor` inherits it).

The icon **set** lives in `@forgekc/core` (`icons.ts`): a typed record `IconName` — core set (T2.11): chevron-down/up/left/right, check, x, plus, minus, search, calendar, menu, info, alert, arrow-right, arrow-left, trash, home, user, globe, copy, sun, moon, eye, eye-off, filter, sort, more-horizontal, more-vertical, upload, download, external-link, settings, grip, play, pause, maximize, minimize, zoom-in, zoom-out, refresh, edit, link, image, file, folder, star, heart, bell, clock, check-circle, x-circle, alert-triangle, user-plus, log-out, mail, phone, lock, unlock, list, grid, columns, sidebar. `packages/core/src/icons.ts` is authoritative; do not restate the count here. An `IconDefinition` is `{ d: string; fill?: boolean }`; `fill: true` renders a filled glyph.

**Extra icons:** `ForgeKCProvider icons` accepts `Record<string, IconDefinition | IconComponent>`, where `IconComponent` is any React component taking `className`, `width`, `height`, `aria-hidden` and `strokeWidth` (lucide icons fit). Entries are looked up before the core set, so an app can override a bundled name.

**Style guide (every bundled icon):** 24×24 grid with 2 px safe padding (no path point outside 2…22); stroke width 1.75 set by the component, round caps and joins; rectangles with rounded corners (radius 2) where a shape has corners; optical size: a square-ish glyph fills about 16×16, a circle about 18 in diameter; one drawing per name, built from lines, rectangles, circles and arcs. Filled glyphs are the exception and use `fill: true`.

**Naming:** every name is kebab-case and unique across the core and extended sets. Former camelCase names stay usable as aliases (`iconAliases` in `@forgekc/core/icons`, resolved by `resolveIconName`). `<Icon name="tableRowAbove" />` renders the path of `table-row-above`. Aliases: `tableRowAbove`→`table-row-above`, `tableRowBelow`→`table-row-below`, `tableColumnLeft`→`table-column-left`, `tableColumnRight`→`table-column-right`, `tableRowDelete`→`table-row-delete`, `tableColumnDelete`→`table-column-delete`, `tableDelete`→`table-delete`.

**Extended entry:** `@forgekc/core/icons/extended` exports `extendedIcons` (about 120 drawings, same `{ d }` shape), `iconCategories` (name → category) and `extendedCategories`. Register them with the provider: `<ForgeKCProvider icons={extendedIcons}>`. The base set stays small because it ships in every bundle; extra icons belong to the extended entry.

## 4. Behaviour (testable rules)

1. **Named vs decorative:** with `label` → `role="img"` + `aria-label`; without → `aria-hidden="true"` (icons are decoration by default).
2. **Unknown name** → in development `console.error('[ForgeKC] <Icon> unknown name "x".')` and renders nothing (fail loud, not blank SVG).
3. `size` → `data-fkc-size` with global size tokens (`--fkc-icon-sm|md|lg` declared on the root); `strokeWidth` → the SVG `stroke-width` attribute.
4. `directional` → class `fkc-icon--directional`; CSS flips with `scale: -1 1` under `[dir="rtl"]` (never mirrored in LTR).
5. Tree-shaking: only the referenced path data ships (record import is side-effect free).
6. An unknown icon name is reported once per name, not on every render; directional icons also mirror inside any element whose `direction` is rtl (`:dir(rtl)`).
7. **Resolution:** provider entry first, then the core set.
8. **Component entries** (function or `$$typeof`): rendered inside `<span class="fkc-icon" data-fkc-size aria-hidden|role+aria-label style>`, with the component given `width="100%" height="100%" aria-hidden` and `strokeWidth`; the wrapper carries the size and the accessible name.
9. **`fill: true` definitions** render the path with `fill="currentColor"` and `stroke="none"`.
10. `color` goes through `cssColor`: `--x` → `var(--x)`, `var(--x)` and CSS colours kept as-is, merged into the root `style` after `style` so it wins.

## 5. A11y

- Decorative by default (`aria-hidden`); meaningful icons carry a `label`.
- For component entries the wrapper is the accessible element; the inner component is always `aria-hidden`.
- `currentColor` inherits contrast from the context tokens (no own colors).

## 6. Required tests

Svg + path from the set; aria-hidden default; label → role/aria-label; size attribute + token usage; strokeWidth attribute; directional class; unknown name → dev error + null render; `iconNames` export sanity; provider component icon inside `.fkc-icon` and aria-hidden without label; `fill: true` → `fill="currentColor"`; `color="--brand"` → `color: var(--brand)`.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; icon geometry drawn from scratch (simple primitives)",
  "referencesConsulted": ["https://www.w3.org/TR/wai-aria-1.2/#img"],
  "assistedBy": null
}
```
