# Spec: Command

- Tier: A (Core) · configKey: `components.defaults.Command`
- Spec source: WAI-ARIA APG combobox with a listbox popup; WAI-ARIA 1.2 `listbox`/`group`/`option`
- Status: approved for implementation (2026-11-14)
- Machine contract: `packages/react/src/Command/component.json`

## 1. Purpose

A command palette: a dialog with a search field and a grouped list of actions, opened from anywhere with a keyboard shortcut.

## 2. DOM structure and classes

- Element: `<dialog class="fkc-dialog">` from the existing Dialog, containing `<div class="fkc-command">`.
- Parts: `root`, `search`, `list`, `group`, `option`, `shortcut`, `empty`.
- The search field is the combobox (`role="combobox"`, `aria-activedescendant`); the list is `role="listbox"` with one `role="group"` per command group and one `role="option"` per command.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| open | boolean | — | Controlled open state |
| defaultOpen | boolean | false | Initial state when uncontrolled |
| onOpenChange | (open: boolean) => void | — | Requested open state on open, selection and close |
| commands | CommandItem[] | — | Required actions: `id`, `label`, optional `group`, `keywords`, `shortcut`, `disabled` and `onSelect` |
| shortcut | string | `Mod+K` | Binding that toggles the palette; uses the provider engine when present |
| placeholder | string | `command.placeholder` | Search field placeholder |
| label | string | `command.label` | Accessible name of the dialog and list |
| texts | { empty?; placeholder? } | — | PropTypes override; provider context then registry |

## 4. Behaviour (testable rules)

1. The existing Dialog renders an input with `role="combobox"` and a `role="listbox"` grouped by `role="group"` elements with labels; `aria-activedescendant` follows the active command.
2. Typing filters by label and keywords with a local fuzzy match (characters in order, case-insensitive, best matches first); ArrowDown/ArrowUp move the active command, Home/End jump, Enter runs it and closes, Escape closes. Keyboard movement scrolls the active command into view inside the capped list, and hovering a disabled command does not move the highlight.
3. The shortcut toggles the palette from anywhere except editable fields that are not the palette's own input; a binding with modifiers also toggles from the palette's field, while a bare single-key binding types there normally. Each command shortcut is rendered with Kbd.
4. With no matches, the empty text from the registry is shown in a polite live region; focus returns to the opener on close.
5. A long group heading is truncated with an ellipsis instead of overflowing the palette.

## 5. A11y

- The combobox pattern (APG) keeps focus in the search field and announces the active option through `aria-activedescendant`. Clicking a command keeps focus in the field, and text in a command label remains selectable.
- Groups are named; options expose their label as the accessible name, with shortcuts hidden from assistive technology.
- Disabled commands use `aria-disabled`; the empty result is announced politely, never by focus movement.
- In forced-colors mode the active command keeps its cue through the system Highlight colours, because the background is its only visual marker.
- The dialog is the existing Dialog: focused on open, Escape closes, and focus returns to the opener.

## 6. Required tests

Render and aria (combobox, listbox, groups, active descendant); filtering by label and keyword and best-match order; ArrowDown/ArrowUp/Home/End; Enter and Escape; shortcut toggle with and without a provider and in editable fields; bare-key binding typed in the field; Kbd rendering; keyboard scrolling; disabled hover; empty live region; focus return; forced-colors cue and group-heading truncation.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/",
    "https://www.w3.org/TR/wai-aria-1.2/#listbox"
  ],
  "assistedBy": null
}
```
