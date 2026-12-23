# Spec: TransferList

- Tier: A (Núcleo) · configKey: `components.defaults.TransferList`
- Spec source: WAI-ARIA group, listbox and option roles; W3C ARIA APG two-panel listbox
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/TransferList/component.json`

## 1. Purpose

Two lists that move items between an available pane and a chosen pane with explicit buttons, so keyboard and screen-reader users never depend on drag and drop.

## 2. Props

`items: Array<{ id: string; label: string; disabled?: boolean }>` (required) · `value?: string[]` / `defaultValue?: string[]` (ids in the chosen list) · `onChange?: (ids: string[]) => void` · `availableLabel?: string` / `chosenLabel?: string` / `label?: string` (accessible name of the group) · `searchable?: boolean` (true when a pane has more than 8 items) · `size?: 'sm' | 'md'` (md) · `texts?: { moveRight?, moveLeft?, moveAllRight?, moveAllLeft?, search? }`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text rendered after the control and linked by `aria-describedby` |
| error | boolean \| string | — | Marks the group invalid (`aria-invalid` on the root); a string is also the message |
| required | boolean | false | `aria-required` on the group and the shared `*` marker (visually hidden, since the group has no visible label) |
| disabled | boolean | false | Disables the search fields, the buttons and every option, and sets `data-fkc-disabled` on the root |
| name | string | — | One hidden input per chosen id, in `items` order, so a native form submits them |

## 3. Behaviour (testable rules)

1. Renders a `role="group"` with two `aria-multiselectable` listboxes and a column of four buttons: move selected right, move selected left, move all right, move all left. Every button takes its accessible name from the registry and is disabled when it has nothing to move.
2. Options are selected with click, Ctrl/Meta+click, Shift+click ranges or Space; ArrowUp/ArrowDown move the active option; Enter moves the focused option to the other list.
3. The buttons are the primary path (no drag and drop); moves are announced through a polite live region with counts.
4. `searchable` filters each list by label; the chosen order follows the order of `items`.
5. The move arrows mirror in right-to-left so they keep pointing at the target pane.

## 4. A11y

The group is named by `label`; each listbox is named by its visible heading. Options are named by their label and description, and expose `aria-selected`, `aria-disabled` and a roving `tabIndex`, so one Tab stop enters a list and the arrow keys move inside it. The empty message sits beside the listbox and describes it. Disabled items are skipped by selection and by the move-all buttons. A visually hidden `role="status"` region announces how many items moved, keeping focus on the button that caused the change.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"]
}
```
