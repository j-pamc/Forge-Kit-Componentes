# Spec: ScrollArea

- Tier: A (Core) · configKey: `components.defaults.ScrollArea`
- Spec source: CSS Overflow; WAI-ARIA `region`; WCAG 2.2 (1.4.3, 2.1.1)
- Status: approved for implementation (2026-11-14)
- Machine contract: `packages/react/src/ScrollArea/component.json`

## 1. Purpose

A bounded scrolling region with consistent scrollbars and optional edge shadows that keeps native scrolling and keyboard behaviour.

## 2. DOM structure and classes

```html
<div class="fkc-scroll-area" tabindex="0" role="region" aria-label="Release notes"
  data-fkc-orientation="vertical" data-fkc-more-start data-fkc-more-end>
  Long content goes here.
</div>
```

Parts: `root`. Attributes: `data-fkc-orientation`, `data-fkc-more-start`, `data-fkc-more-end`.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| children | ReactNode | — | Content inside the scrolling region |
| maxHeight | string | none | CSS length from a token or percentage |
| maxWidth | string | none | CSS length from a token or percentage |
| orientation | vertical \| horizontal \| both | vertical | Sets the scrollable axis and `data-fkc-orientation` |
| shadows | boolean | false | Edge indicators while more content exists |
| label | string | — | Accessible name; without it no `role` is set |

## 4. Behaviour (testable rules)

1. Renders a `div` with `tabIndex` 0, `role="region"` and `aria-label` from `label`; without `label` no role is set but the element stays focusable. Overflow follows `orientation`; wheel, touch, arrow keys and PageUp/PageDown stay native.
2. Scrollbars use `scrollbar-width` and `scrollbar-color` with component tokens; no custom scrolling implementation.
3. With `shadows`, `data-fkc-more-start` and `data-fkc-more-end` are updated on scroll and resize (ResizeObserver); CSS paints a gradient on each edge that still has content.
4. The region never forces the page to scroll sideways: `min-inline-size: 0` and `max-inline-size: 100%`.
5. A caller `tabIndex` replaces the default tab stop; the focus ring keeps an outline in forced-colors mode.

## 5. A11y

A focusable scroll container lets keyboard users scroll without a pointer (WCAG 2.1.1). The `region` role is only added when a name exists, so an unnamed focusable box is not announced as a landmark. Edge gradients are decorative and never the only signal because native scrollbars remain visible.

## 6. Required tests

Focusability, role and accessible name with and without `label`; orientation attribute; scrollbar and containment CSS; shadow attributes on scroll and resize; `shadows` off leaves no indicators.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-color",
    "https://www.w3.org/WAI/ARIA/apg/patterns/region/"
  ],
  "assistedBy": null
}
```
