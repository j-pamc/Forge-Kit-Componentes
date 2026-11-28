# Spec: ShortcutPanel

- Tier: A (Core) · configKey: `components.defaults.ShortcutPanel`
- Spec source: WAI-ARIA modal dialog pattern; WCAG 2.2 keyboard shortcuts (2.1.4)
- Status: approved for implementation (2026-11-14)
- Machine contract: `packages/react/src/ShortcutPanel/component.json`

## 1. Purpose

A dialog that lists the real keyboard shortcuts registered in the shortcut engine, with search, grouping by scope and an optional remap action.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| open | boolean | — | Required; controlled dialog state |
| onOpenChange | (open: boolean) => void | — | Required; called on dismissal |
| title | string | `shortcutPanel.title` | Also the accessible name of the dialog |
| searchable | boolean | true | Shows the search field and the result count |
| overrides | Record<string, string[]> | — | Rendered keys by shortcut id |
| onRemap | (id: string, keys: string[]) => void | — | Enables the Change action |
| groupBy | scope \| none | scope | Scope headings or one flat list |
| texts | { title?, search?, empty?, change?, recording?, conflict? } | — | Visible text overrides |

## 3. Behaviour (testable rules)

1. Reads `useShortcutEngine().list()` while open; each row shows the description (or the id) and keys with `Kbd`, applying `overrides`. Without an engine the empty text is shown.
2. Renders inside `Dialog` (focus trap, Escape closes, labelled by the title); a search field filters by description, id and keys as the user types and announces the result count in a polite live region.
3. Under `groupBy="scope"` rows appear under the global, page and component headings; groups without matches are hidden.
4. With `onRemap`, Change starts recording (live text "Press the new keys"); the next chord is captured on the dialog keydown listener, shown, confirmed with Enter and cancelled with Escape. A chord that collides with another listed shortcut shows the conflict text and is not applied.
5. Remapping only calls `onRemap`; the engine is never mutated and there are no new dependencies.
6. The list scrolls in its own container, never widens the page and uses logical properties for RTL.
7. The result-count live region exists only when `searchable` is on.

## 4. A11y

- The dialog is labelled by its visible title; the search field has an accessible label.
- The result count and the recording prompt are polite live regions; a conflict is an alert.
- Keys are exposed through the semantic `kbd` element.
- Escape cancels recording before it closes the dialog; focus stays inside the dialog.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    "https://www.w3.org/TR/WCAG22/#keyboard-shortcuts"
  ],
  "assistedBy": null
}
```
