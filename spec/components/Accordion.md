# Spec: Accordion

- Tier: A (Núcleo) · configKey: `components.defaults.Accordion`
- Spec source: APG Accordion pattern
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Accordion/component.json`

## 1. Purpose

Stacked sections; a heading holds the toggle button (APG accordion).

## 2. Structure DOM

```html
<div class="fkc-accordion" role="group" aria-label="{label}" data-fkc-type="single">
  <div class="fkc-accordion__item" data-fkc-open>
    <h3 class="fkc-accordion__heading">            <!-- headingLevel 1..6 -->
      <button class="fkc-accordion__trigger" id="{triggerId}" aria-expanded="true" aria-controls="{panelId}">
        <span class="fkc-accordion__title">Shipping</span>
        <span class="fkc-accordion__icon" aria-hidden="true">…chevron…</span>
      </button>
    </h3>
    <div class="fkc-accordion__panel" id="{panelId}" role="region" aria-labelledby="{triggerId}">
      <div class="fkc-accordion__content">…</div>
    </div>
  </div> …
</div>
```

Parts: `root`, `item`, `heading`, `trigger`, `title`, `icon`, `panel`, `content`.
Attributes: `data-fkc-type` (single|multiple), `data-fkc-open` (on the open item).

## 3. Props

`items: { id, title, content, disabled? }[]` · `type?` ('single') · `collapsible?` (false — single mode keeps one open) · `defaultValue?: string | string[]` · `value?`/`onChange?` (open ids) · `headingLevel?` (3) · `label?`.

## 4. Behaviour (testable rules)

1. **Header is a button inside a heading** (A21): `<h{level}><button aria-expanded aria-controls>` — never a clickable div.
2. **`type="single"`** opens at most one; with `collapsible` the open one can close; `multiple` allows any number.
3. `aria-expanded` follows state; the panel is `hidden` when closed (content unreachable while closed); `data-fkc-open` marks open items.
4. `disabled` items render a disabled trigger (never opens).
5. Controlled `value` wins over `defaultValue`; `onChange` receives the new open-id list.
6. **No loose strings** (chevron is our icon, `aria-hidden`).
7. The root is `role="group"`; `label` becomes its accessible name.
8. Each trigger carries a unique `id` and its panel is `role="region"` with `aria-labelledby` pointing at that trigger. Ids derived from item ids are normalised to valid DOM ids without whitespace and stay unique even when two items share an id.
9. Open ids follow `items`: an id whose item was removed is dropped from state (or from the effective controlled value) and `onChange` receives the reconciled list. With `type="single"`, a controlled value with several ids renders only one open panel.

## 5. A11y

- Real headings keep the document outline; the button carries the state; the root is a named `group`; panels are named regions labelled by their trigger (`aria-controls` + `aria-labelledby`).
- Keyboard = native buttons (Tab/Enter/Space) — no custom handler to get wrong.

## 6. Required tests

Heading level mapping and button-in-heading; single opens one at a time; collapsible closes; multiple keeps several; aria-expanded/hidden/data-fkc-open; disabled no-op; controlled + onChange; defaultValue (string and array); group name; panel label and region role; unique normalised ids; reconciliation when items are removed; single-mode normalisation of a controlled list.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG accordion pattern description",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/accordion/"],
  "assistedBy": null
}
```
