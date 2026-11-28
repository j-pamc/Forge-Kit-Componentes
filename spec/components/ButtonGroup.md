# Spec: ButtonGroup

- Tier: A (Core) · configKey: `components.defaults.ButtonGroup`
- Spec source: WAI-ARIA `role="group"`; W3C ARIA APG Button pattern
- Status: approved for implementation (2026-11-13)
- Machine contract: `packages/react/src/ButtonGroup/component.json`

## 1. Purpose

Groups related Buttons on one line (or in a column) so they read as one control.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| orientation | horizontal \| vertical | horizontal | Direction of the group |
| size | sm \| md \| lg | md | Group-level token via `data-fkc-size`; children keep their own props |
| attached | boolean | true | Merges borders and radii between neighbours; `false` keeps a gap |
| label | string | — | Accessible name; the root is `role="group"` and `aria-label` comes from this |
| className | string | — | Extra class on the root |
| children | node | — | The Buttons in the group |

## 3. Behaviour

1. Root is a `div` with class `fkc-button-group`, `data-fkc-orientation`, `data-fkc-size` and `data-fkc-attached`. `role` defaults to `group`; a `role` passed by the caller is kept, so the group can also be a `toolbar` or another container role.
2. Attached groups remove the inner radii and overlap inner borders by one stroke token (`--fkc-button-group-overlap`) so there is no double border. Only direct children that are buttons or that wrap a button take part in the merged stroke; separators and plain content keep their own geometry and place in the row.
3. A detached group wraps onto the next line when the host is too narrow; an attached row scrolls along its axis and keeps room for the focus ring instead of pushing past the parent.
4. A focused member is painted above its overlapped neighbour, so its focus ring is never covered by the following button.
5. In forced-colors mode the merged stroke stays visible (children keep a `ButtonText` border) and the focused member keeps a `Highlight` outline.
6. It adds no keyboard behaviour: every child Button stays in the normal tab order (no roving focus, no arrow keys).
7. The accessible name comes from `label`; a caller's `aria-label` wins over it and `aria-labelledby` is forwarded untouched, so an external element can name the group. Without any of them the group has no name and a development console error is logged once per mount.

## 4. A11y

- `role="group"` with `aria-label` when `label` is given; a caller may override the role, the `aria-label` or name the group with `aria-labelledby`. The name describes the set of actions.
- Children stay native buttons, so each keeps its own accessible name, focus ring and Enter/Space behaviour.
- Attached styling is visual only: no state or information depends on the merged border.


## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/TR/wai-aria-1.2/#group",
    "https://www.w3.org/WAI/ARIA/apg/patterns/button/"
  ],
  "assistedBy": null
}
```
