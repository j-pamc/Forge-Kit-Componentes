# Spec: SplitButton

- Tier: A (Core) · configKey: `components.defaults.SplitButton`
- Spec source: W3C ARIA APG menu button pattern; WAI-ARIA `aria-haspopup="menu"`
- Status: approved for implementation (2026-11-13)
- Machine contract: `packages/react/src/SplitButton/component.json`

## 1. Purpose

A primary action button joined to a menu button with secondary actions.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| label | node | — | **Required**: primary action text |
| onClick | () => void | — | Called when the primary action is clicked |
| items | Array<{ id; label; onSelect; disabled? }> | — | **Required**: secondary actions in the menu |
| variant | primary \| secondary \| outline | primary | Shared visual style of both buttons |
| size | sm \| md \| lg | md | Shared height and text size token |
| disabled | boolean | false | Disables both buttons |
| menuLabel | string | `splitButton.menuLabel` text | Accessible name of the arrow button |

## 3. Behaviour

1. Renders a `ButtonGroup` with two real buttons: the action button and a menu button with `aria-haspopup="menu"` and `aria-expanded`; the menu reuses `DropdownMenu` and the buttons reuse `Button`.
2. ArrowDown on the action button, or Alt+ArrowDown, opens the menu with the first item focused; Escape closes it and returns focus to the menu button.
3. Selecting an item calls its `onSelect` and closes the menu; a disabled item cannot be selected.
4. `disabled` disables both buttons.
5. An empty `items` list opens no menu (the caret and ArrowDown do nothing).

## 4. A11y

- The action button and the menu button are separate native buttons with their own accessible names.
- The menu button exposes `aria-haspopup="menu"` and reflects the open state through `aria-expanded`.
- The menu is the shared APG menu surface: roving focus, typeahead, Escape to close and focus return to the menu button.
- Disabled styling is never the only signal: both native buttons are disabled.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/menubutton/",
    "https://www.w3.org/TR/wai-aria-1.2/#aria-haspopup"
  ],
  "assistedBy": null
}
```
