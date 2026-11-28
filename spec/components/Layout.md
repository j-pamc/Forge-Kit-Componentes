# Spec: Layout — Stack, Grid, GridItem, Container

- Tier: A (Núcleo) · configKey: `components.defaults.Stack` / `Grid` / `GridItem` / `Container`
- Spec source: CSS Flexbox, CSS Grid and CSS Containment — no third-party code
- Status: approved for implementation (2026-11-10)
- Contract: `packages/react/src/Stack/component.json`, `Grid/component.json`, `GridItem/component.json`, `Container/component.json`
- Composes: nothing; pure layout primitives

## 1. Purpose

Four presentational primitives for the shell and the docs: `Stack` for one-dimensional flow, `Grid` + `GridItem` for the 12-column responsive layout, and `Container` for readable page widths. They add no roles, no state and no runtime dependency; spacing always comes from the `--fkc-space-*` tokens.

## 2. Structure DOM

```html
<div class="fkc-stack" data-fkc-direction="column" data-fkc-gap="md">…</div>

<div class="fkc-grid" style="--fkc-grid-columns: 12">
  <div class="fkc-grid-item" style="--fkc-grid-span: 12; --fkc-grid-span-md: 6">…</div>
</div>

<div class="fkc-container" data-fkc-size="lg" data-fkc-padding="md">…</div>
```

Parts: Stack `root`; Grid `root`; GridItem `root`; Container `root`.
Attributes: `data-fkc-direction`, `data-fkc-gap`, `data-fkc-align`, `data-fkc-justify`, `data-fkc-wrap` (Stack); `data-fkc-gap` (Grid); `data-fkc-size`, `data-fkc-padding` (Container); inline `--fkc-grid-columns`, `--fkc-grid-span`, `--fkc-grid-span-sm/md/lg` (Grid/GridItem).

## 3. Props

### Stack

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| as | ElementType | `'div'` | any semantic element (`ul`, `section`, …) |
| direction | `'row' \| 'column'` | `'column'` | flex direction, reversed in RTL by the browser |
| gap | `'none' \| 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | maps to space 0/1/2/3/4/6 |
| align | `'start' \| 'center' \| 'end' \| 'stretch' \| 'baseline'` | — | cross axis |
| justify | `'start' \| 'center' \| 'end' \| 'between' \| 'around'` | — | main axis |
| wrap | boolean | false | `flex-wrap: wrap` |
| className | string | — | root |

### Grid

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| as | ElementType | `'div'` | semantic wrapper |
| columns | number | 12 | repeat count of `minmax(0, 1fr)` |
| gap | same as Stack | `'md'` | grid gap |
| className | string | — | root |

### GridItem

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| span | number | 1 | base `grid-column: span n` |
| spanSm | number | — | container ≥ 30rem |
| spanMd | number | — | container ≥ 48rem |
| spanLg | number | — | container ≥ 64rem |
| as | ElementType | `'div'` | semantic wrapper |
| className | string | — | item |

### Container

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| as | ElementType | `'div'` | semantic wrapper |
| size | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | `'lg'` | max inline size 40/48/64/80rem or none |
| padding | `'none' \| 'sm' \| 'md' \| 'lg'` | `'md'` | space 0/2/4/6 |
| className | string | — | root |

Follow the props conventions: no aliases, positive booleans, `as` instead of wrapper `div` soups.

## 4. Behaviour (testable rules)

1. **Classes and attributes:** each primitive renders one root with its class and data attributes only when the prop is set (`data-fkc-direction` and `data-fkc-gap` are always present).
2. **`as`:** `as` replaces the element without losing className, data attributes or passed ARIA attributes.
3. **Stack:** direction row/column, wrap, align and justify map to the matching flex values; gap maps through the token scale and never uses a literal length.
4. **Grid:** `columns` becomes `--fkc-grid-columns` (clamped to at least 1) and the CSS template uses `repeat(var(...), minmax(0, 1fr))`; the grid is the container for its items.
5. **GridItem:** `span` defaults to 1 and becomes `--fkc-grid-span`; `spanSm/Md/Lg` become their custom properties only when provided. The item has `min-inline-size: 0` so long content never forces overflow.
6. **Container queries:** the item spans respond to the Grid width, not the viewport: ≥30rem uses `spanSm`, ≥48rem `spanMd`, ≥64rem `spanLg`, each falling back to the previous value.
7. **Container:** size maps to a max inline size and centres with `margin-inline: auto`; padding maps to the token scale. `full` removes the max width.
8. **RTL:** only logical properties are used (`margin-inline`, `padding-inline`); the browser mirrors flex/grid flow.
9. **No hidden semantics:** the primitives never add a role or change DOM order; `as` is the way to provide list/section/nav semantics.

## 5. A11y

- Purely presentational; no ARIA added or removed. `as` lets the consumer choose the correct native element.
- Container-query reflow changes only the column span, never the DOM order, so keyboard and screen-reader reading order stay stable.
- Spacing and widths come from tokens, so high-contrast, density and reduced-transparency themes keep working.

## 6. Required tests

Root class/attributes; `as` with ARIA passthrough; Stack direction/gap/align/justify/wrap; Grid columns inline property and minimum clamp; GridItem span and responsive properties; Container sizes/padding; item min-width style; no role added.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-10",
  "declaration": "No third-party source code consulted or copied; implemented from the CSS Flexbox, CSS Grid and CSS Containment specifications and the project's own inventory.",
  "referencesConsulted": [
    "https://www.w3.org/TR/css-flexbox-1/",
    "https://www.w3.org/TR/css-grid-1/",
    "https://www.w3.org/TR/css-contain-3/"
  ],
  "assistedBy": null
}
```
