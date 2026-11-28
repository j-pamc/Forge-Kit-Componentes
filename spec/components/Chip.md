# Spec: Chip

- Tier: A (Núcleo) · configKey: `components.defaults.Chip`
- Spec source: WAI-ARIA `aria-pressed`; WCAG 1.4.1 use of color
- Status: approved for implementation (2026-11-13)
- Contract: `packages/react/src/Chip/component.json`

## 1. Purpose

A compact selectable or removable label (filter chip, choice chip, input chip).

## When to use

Use Chip when the user acts on the label: a filter to toggle, a value to remove, or a choice to click.

| Question | Chip | Badge |
| --- | --- | --- |
| Interactive? | Yes — select, remove or click it | No — a static label |
| Shows a status or count? | No — it shows a filter or a value | Yes — that is its job |
| Selectable or removable? | Yes — toggle or remove it | No |

See [Badge](./Badge.md) for a static status or count, often placed on another element.

## 2. Structure DOM

```html
<span class="fkc-chip" data-fkc-selected="true" data-fkc-variant="outlined" data-fkc-size="md">
  <button class="fkc-chip__toggle" type="button" aria-pressed="true">
    <span class="fkc-chip__icon" aria-hidden="true">…</span>
    <span class="fkc-chip__check" aria-hidden="true">✓</span>
    <span class="fkc-chip__label" title="Design">Design</span>
  </button>
  <button class="fkc-chip__remove" type="button" aria-label="Remove Design">×</button>
</span>
```

Parts: `root`, `toggle`, `icon`, `check`, `label`, `remove`. Attributes: `data-fkc-selected`, `data-fkc-variant`, `data-fkc-size`, `data-fkc-disabled`.

The root is always a `span`. A non-selectable chip renders no `toggle` button and places the icon, check and label directly in the root.

## 3. Props

`label: string` (required) · `selected?: boolean` · `defaultSelected?: boolean` · `onSelectedChange?: (selected: boolean) => void` · `onRemove?: () => void` · `variant?: 'filled' | 'outlined'` (outlined) · `size?: 'sm' | 'md'` (md) · `icon?: ReactNode` · `disabled?: boolean` · `texts?: { remove? }`.

## 4. Behaviour (testable rules)

1. A selectable chip renders a `button.fkc-chip__toggle` inside the root with `aria-pressed` reflecting `selected`; Enter and Space toggle it and call `onSelectedChange`; a non-selectable chip renders no toggle button. The root element stays a `span` when selectability props arrive after mount.
2. With `onRemove` a separate remove button with accessible name `Remove <label>` is rendered. It is a sibling of the toggle, never a child, so no button is nested inside another button. Backspace/Delete on the chip calls `onRemove`; the remove button is in the tab order.
3. `data-fkc-selected`, `data-fkc-variant` and `data-fkc-size` are set on the root, and `data-fkc-disabled` is added when `disabled` is true; selected is never shown by color alone (a check mark icon and font weight are added).
4. `disabled` disables the toggle and the remove button and sets `aria-disabled` on both. The root carries `data-fkc-disabled` for the visual state; a plain `span` does not support `aria-disabled`, so the root never claims it.
5. A controlled chip that becomes uncontrolled keeps the last value of `selected` as its internal state.
6. The label truncates with an ellipsis and keeps the full text in `title`, so a long label stays recoverable.
7. The icon and check slots keep a `--fkc-size-16` minimum on both axes and grow with their content instead of squashing larger icons.
8. The remove target is `--fkc-hit-min` wide and `--fkc-chip-min-h` tall, so it is not smaller than the chip and does not stretch a `sm` chip under a coarse pointer.
9. In forced-colors mode the chip keeps a `ButtonText` edge, a selected chip keeps a `Highlight` edge, and both focusable controls draw a `Highlight` outline, because the `box-shadow` ring is invisible there.

## 5. A11y

The toggle is a real button with `aria-pressed`, so it is keyboard operable and announced as a toggle. The remove control is a separate button in the tab order with a name that includes the chip label; it is a sibling of the toggle, so browsers never reparent it. Selection always adds the check mark and the heavier weight, never colour alone. Disabled state is announced on the real controls, not on a bare `span`.

## 6. Required tests

Selectable toggle and `aria-pressed`; Enter/Space toggling; non-selectable span without a toggle; remove button name, tab order, sibling markup and Backspace/Delete removal; data attributes and the check mark; disabled state on both buttons and `data-fkc-disabled` on the root; controlled-to-uncontrolled state; title on the truncated label; and the remove target, icon slot, focus ring and forced-colors rules read from the CSS source.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/button/",
    "https://www.w3.org/TR/wai-aria-1.2/#aria-pressed"
  ],
  "assistedBy": null
}
```
