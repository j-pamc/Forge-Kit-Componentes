# Spec: Badge

- Tier: A (Core) · configKey: `components.defaults.Badge`
- Spec source: WAI-ARIA (role/status on labels); own conventions — **never color alone**
- Status: approved for implementation (2026-11-07)
- Machine contract: `packages/react/src/Badge/component.json`

## 1. Purpose

Short label that classifies or highlights something (state, category, count). Not actionable unless `removable`.

## When to use

Use Badge for a static label that describes something — a status in a column or a count on an icon. It is a label, not a control. Use Chip when the user interacts with the label.

| Question | Badge | Chip |
| --- | --- | --- |
| Interactive? | No — a static label | Yes — select, remove or click it |
| Shows a status or count? | Yes — that is its job | No — it shows a filter or a value |
| Selectable or removable? | No | Yes — toggle or remove it |

See [Chip](./Chip.md) for filters, choices and removable values.

## 2. DOM structure and classes

- Element: `<span class="fkc-badge">`.
- Parts: `root`, `dot`, `label`, `remove`.
- Attributes: `data-fkc-variant`, `data-fkc-size`, `data-fkc-clickable` (only when `onClick` is given).
- Role: `status` by default; `button` when `onClick` is given (see section 4).

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| variant | neutral \| primary \| success \| warning \| danger \| info | neutral | Each variant has color **and** label text (never color alone) |
| size | sm \| md | md | |
| dot | boolean | false | Decorative `aria-hidden` dot |
| removable | boolean | false | `remove` button with `aria-label` (`badge.remove` text); only with `onRemove` |
| onRemove | () => void | — | Click on remove does not bubble (does not trigger the parent); proves the remove control |
| children | node | — | **Required** (or `aria-label`): without visible text there is a dev error; an empty or whitespace-only string counts as missing |
| texts | { remove? } | — | As in Button (provider context overrides) |

## 4. Behavior and keyboard

1. Without `children` or `aria-label` → `console.error('[ForgeKC] <Badge> no text. Never color alone: add children or aria-label.')` (dev). A `children` value that is an empty or whitespace-only string also counts as missing text.
2. `removable` together with `onRemove`: `<button type="button" class="fkc-badge__remove">` with `aria-label` — native Enter/Space; `stopPropagation` on click. Without `onRemove` no button is rendered, so a control that does nothing never enters the tab order.
3. Label always visible; `dot` is not the only path to the information.
4. The root has `role="status"`, so a label that changes (for example a count) is announced.
5. With `onClick` the root is a keyboard button: `role="button"`, `tabIndex` 0 unless the caller sets it, `data-fkc-clickable="true"` and Enter/Space activate the click. A focus ring follows `--fkc-focus-ring`.
6. Removing moves focus to the next focusable control after the badge, or to the previous one when nothing follows it, before `onRemove` runs.
7. The `dot` takes both axes from `--fkc-size-8`.
8. The remove target keeps `--fkc-hit-min` inline and takes its block size from `--fkc-badge-min-h`, so a coarse pointer does not make the badge taller.
9. In forced-colors mode the `dot` draws with `CanvasText`, so it does not disappear.

## 5. A11y

- Color is never the only indicator (WCAG 1.4.1) — the label conveys the state.
- `dot`: `aria-hidden="true"`.
- `role="status"` on the root announces a changing label; when `onClick` is given the root becomes `role="button"` and is reached and operated from the keyboard.
- Removing never drops focus on the document body.
- Contrast of the variant/on-variant pairs validated in T2.8.

## 6. Required tests

Render, variants and sizes (attributes), aria-hidden dot, removable with accessible name and click called without bubbling, no button without `onRemove`, focus moved on remove, status role, keyboard button for `onClick`, dev error without text or with a blank string, texts by prop and by context, and the dot token, remove block size, clickable focus ring and forced-colors rule read from the CSS source.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
