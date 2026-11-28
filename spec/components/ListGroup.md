# Spec: ListGroup

- Tier: A (Core) · configKey: `components.defaults.ListGroup`
- Spec source: WAI-ARIA list semantics, `aria-current` and `aria-disabled`; own conventions
- Status: approved for implementation (2026-11-14)
- Machine contract: `packages/react/src/ListGroup/component.json`

## 1. Purpose

A vertical list of related items, optionally selectable or navigable, with title, description and trailing content.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| items | Array<{ id; title; description?; icon?; trailing?; href?; disabled? }> | — | **Required**; `href` makes the item a link and `onSelect` makes it a button |
| selected | string | — | Controlled id of the selected item |
| defaultSelected | string | — | Initial selected id when the component is uncontrolled |
| onSelect | (id: string) => void | — | Receives the selected item id, never the event |
| variant | plain \| bordered \| flush | bordered | Visual treatment, exposed as `data-fkc-variant` |
| label | string | `listGroup.label` text | Accessible name of the list |
| size | sm \| md | md | Text and spacing token, exposed as `data-fkc-size` |
| ordered | boolean | false | Renders an `ol` and shows the numbers 1., 2., … in the leading slot |
| reorderable | boolean | false | Enables the grip drag and the Alt keys to move items |
| order | string[] | — | Controlled item ids in display order; items missing from it keep their place at the end |
| defaultOrder | string[] | — | Initial order when `order` is not controlled |
| onReorder | (ids: string[]) => void | — | Receives the full id order after every move |
| reorderControls | boolean | false | Shows Move up, Move down, Move to top and Move to bottom buttons for the selected item; needs `reorderable` |

## 3. Behaviour (testable rules)

1. Renders a `ul` with `aria-label`; items with `href` are links, items with `onSelect` are buttons inside the `li`, and plain items are text.
2. With selection support the selected item has `aria-current="true"` and `data-fkc-selected`; Enter and Space activate a button, and ArrowDown/ArrowUp move focus between enabled actionable items.
3. Disabled items are not focusable and carry `aria-disabled="true"`; a disabled button is also `disabled` and a disabled link leaves the tab order.
4. `variant` sets `data-fkc-variant`; long titles and descriptions wrap with `overflow-wrap: anywhere` and never overflow the list.
5. A key press that the browser also turns into a click selects once (the click that follows is swallowed until the key is up); selection and focus keep an outline in forced-colors mode.
6. With `reorderable`, Alt+ArrowUp and Alt+ArrowDown move the focused item one position, Alt+Home and Alt+End move it to the top or bottom, and focus stays on the moved item. Dragging the grip moves an item to the row under the pointer and shows a drop line.
7. A move never passes a disabled item and a disabled item cannot be moved; every move is announced in a polite live region as "{label} moved to position {position} of {total}".

## 4. A11y

- `ul`/`li` keep the list semantics and the item count; the accessible name identifies the list.
- Selection is expressed with `aria-current`, never colour alone (WCAG 1.4.1); the highlight is a visual companion.
- Disabled items expose `aria-disabled` and are removed from the tab order; focus stays on enabled items only.
- Keyboard focus moves with ArrowDown/ArrowUp and activation works with Enter and Space; the focus ring uses the shared token.
- Logical CSS properties mirror the layout under `dir="rtl"`.
- The number and the grip are decorative (`aria-hidden`); the ordered list keeps the item count and order for assistive technology.
- The drop line uses a token colour and gains an outline in forced-colors mode; no animation runs, so reduced motion needs no change.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
