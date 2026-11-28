# Spec: Nav

- Tier: A (Core) · configKey: `components.defaults.Nav`
- Spec source: WAI-ARIA navigation landmark and `aria-current`
- Status: approved for implementation (2026-11-14)
- Machine contract: `packages/react/src/Nav/component.json`

## 1. Purpose

A list of navigation links (or buttons) laid out as tabs, pills or a plain list, horizontally or vertically.

## 2. DOM structure and classes

```html
<nav class="fkc-nav" aria-label="Sections" data-fkc-orientation="horizontal" data-fkc-variant="plain">
  <ul class="fkc-nav__list">
    <li class="fkc-nav__item">
      <a class="fkc-nav__link" href="#home" aria-current="page">Home</a>
    </li>
  </ul>
</nav>
```

Parts: `root`, `list`, `item`, `link`, `button`. Attributes: `data-fkc-orientation`, `data-fkc-variant`.

## 3. Props

`items` (required): array of `{ id, label, href?, onSelect?, disabled?, current? }` · `orientation?: 'horizontal' | 'vertical'` (`horizontal`) · `variant?: 'plain' | 'tabs' | 'pills'` (`plain`) · `label?: string` (accessible name; defaults to the `nav.label` text) · `linkComponent?: ElementType` (router link, `a`).

## 4. Behaviour (testable rules)

1. Renders a `nav` with `aria-label` and a `ul`; items with `href` are links, items with `onSelect` are buttons; the current item has `aria-current="page"`; disabled items have `aria-disabled` and are not focusable.
2. Plain link semantics are kept: Tab moves through every link, with no roving tabindex and no `role="tablist"` — this is navigation, not a tabs widget.
3. `orientation` and `variant` set `data-fkc-orientation` and `data-fkc-variant`; a horizontal nav wraps or scrolls inside its own container and never widens the page.
4. A caller `aria-label` names the landmark in place of the default text; focus and the current page stay visible in forced-colors mode.

## 4.1 Responsive behaviour (RS1)

Nav observes its own inline size (`fkc-nav` container plus `ResizeObserver`), so it collapses
correctly wherever it is placed.

- **Horizontal:** the items that fit stay inline; the rest move into a More button and a
  `role="menu"` with `role="menuitem"` entries. The button exposes `aria-haspopup="menu"` and
  `aria-expanded`; Escape closes the menu and returns focus to the button. `data-fkc-overflow`
  marks the collapsed state.
- **Vertical:** the list keeps every item at every width — no More menu and no hidden links.
- **Wide:** no measurement overflow, so all links remain in the normal tab order with plain link
  semantics (no `tablist`).

## 5. A11y

- The `nav` landmark always has an accessible name: `label`, then the provider `nav.label`, then the registry default.
- Native links keep their browser and assistive-technology behaviour; `aria-current="page"` conveys the current destination.
- Disabled items keep `aria-disabled="true"` and leave the tab order (`tabIndex="-1"`), and disabled buttons also use the native `disabled` attribute.
- The current item is marked by text weight and a surface, not by colour alone (WCAG 1.4.1).

## 6. Required tests

Landmark name and list; links versus buttons; `aria-current="page"`; `aria-disabled` and non-focusable disabled items; no tablist or tab roles and no roving tabindex; orientation and variant attributes; CSS containment (`max-inline-size`, `flex-wrap`, `overflow-x`); custom `linkComponent`; default and provider label text.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/navigation.html",
    "https://www.w3.org/TR/wai-aria-1.2/#aria-current"
  ],
  "assistedBy": null
}
```
