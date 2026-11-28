# Spec: Scrollspy

- Tier: A (Núcleo) · configKey: `components.defaults.Scrollspy`
- Spec source: WAI-ARIA `aria-current`; CSSOM View `scrollIntoView`; Intersection Observer
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/Scrollspy/component.json`

## 1. Purpose

A table-of-contents navigation ("On this page") that highlights the section currently in view. It belongs in the Navigation group of the catalogue.

## 2. Props

`items: Array<{ id: string; label: string; level?: 1 | 2 | 3 }>` (required; `id` is the id of the section element; levels 2 and 3 are progressively indented) · `label?: string` (accessible name; defaults to the `scrollspy.label` text) · `title?: string` (visible heading; defaults to the `scrollspy.title` text; an empty string hides it) · `offset?: number` (pixels from the top that count as in view, default 80) · `onActiveChange?: (id: string) => void` · `container?: string` (CSS selector of a scrolling container; the window by default) · `sticky?: boolean` (pins the index to the top of its scroll container) · `collapsible?: boolean` (collapses the index into a disclosure in narrow containers) · `defaultExpanded?: boolean` (with `collapsible`, start the narrow disclosure open; default false).

## 3. Behaviour (testable rules)

1. Renders a named `nav` with an optional title and an ordered list of links to `#id`; the link of the section in view has `aria-current="location"` and `data-fkc-active`, with a coloured left bar.
2. The active section is computed in an effect with `IntersectionObserver` (`rootMargin` derived from `offset`) and falls back to a scroll handler; nothing runs on the server and the first render has no active link, so server and client output match.
3. Clicking a link scrolls smoothly unless `prefers-reduced-motion` is set, updates the active item immediately and moves focus to the target section (adding `tabindex="-1"` when missing).
4. Levels 2 and 3 are indented progressively with a logical property (`padding-inline-start`).
5. A long link list scrolls inside its slot instead of pushing past it.
6. `title` defaults to the `scrollspy.title` text and can be overridden or hidden with an empty string.
7. `sticky` pins the index with `position: sticky` at `--fkc-scrollspy-sticky-top`.
8. With `collapsible`, a narrow container shows a disclosure labelled by the title; the toggle carries `aria-expanded` and `aria-controls`, and the list stays visible in wide containers whatever the toggle state.

## 4. A11y

The navigation landmark is named by `label` → context `scrollspy.label` → the English default. The visible heading comes from `title` → context `scrollspy.title` → the English default. The current section is exposed through `aria-current="location"` and the visible link text, never by colour alone. Activating a link moves focus to the target section so keyboard and screen-reader users continue from that content, and the smooth scroll is skipped when the user prefers reduced motion. In the mobile disclosure the toggle exposes its state with `aria-expanded` and points at the list with `aria-controls`.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/TR/wai-aria-1.2/#aria-current",
    "https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API"
  ],
  "assistedBy": null
}
```
