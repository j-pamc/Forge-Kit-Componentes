# Spec: InplaceEdit

- Tier: B (Extensão) · configKey: `components.defaults.InplaceEdit`
- Spec source: WAI-ARIA button and textbox roles; WCAG 1.4.1, 3.3.1, 4.1.2
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/InplaceEdit/component.json`

## 1. Purpose

Shows a value as text that turns into an input when activated, so it can be edited in place.

## 2. Props

`value?: string` · `defaultValue?: string` · `onChange?: (value: string) => void` (called on confirm) · `onCancel?: () => void` · `label: string` (required: accessible name of the field) · `placeholder?: string` (also shown in the editor when the value is empty) · `disabled?: boolean` · `multiline?: boolean` (false) · `saveOnBlur?: boolean` (true: blur confirms; false: blur cancels) · `validate?: (value: string) => boolean | string` (a string is the reason for rejection) · `error?: boolean | string` · `errorMessage?: string` · `texts?: { edit?, editing?, saved?, canceled?, invalid? }`.

## 3. Behaviour (testable rules)

1. Display mode is a button showing the value (or the placeholder) with the accessible name `Edit <label>`; click, Enter or F2 enter edit mode and focus the input with the text selected.
2. In edit mode Enter (Ctrl+Enter when multiline) confirms: `validate` runs, a rejection keeps edit mode and shows the reason with the error convention; Escape cancels and restores the previous value and calls `onCancel`; blur confirms, or cancels when `saveOnBlur={false}`. A rejection on blur keeps the editor open and returns focus to the field when focus did not move to another control.
3. Mode changes are announced through a polite live region, using the `inplaceEdit.editing`, `inplaceEdit.saved` and `inplaceEdit.canceled` texts; focus returns to the display button after confirm or cancel.
4. IME composition must not confirm or cancel.
5. `disabled` prevents activation and marks the display button disabled; `error` and `errorMessage` expose `aria-invalid` and the message through `aria-describedby`.
6. An unchanged draft closes the editor without calling `onChange`; a blur toward another control does not pull focus back to the display button; borders use the stroke token and focus keeps an outline in forced-colors mode.
7. The editor is the library Input/Textarea and keeps the display's font, padding, stroke and minimum size, so switching modes does not shift the layout. A controlled `value` change while editing updates the draft.

## 4. A11y

The display is a native button named `Edit <label>`, so it is keyboard operable and announces its purpose. The editor is a labelled textbox (or textarea when multiline) with the same accessible name and `aria-invalid` plus `aria-describedby` when rejected. Errors are shown in text and with the danger border, never by colour alone. The polite status region announces entering, saving and canceling, and focus returns to the display button after either outcome. IME composition is ignored until it ends.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/button/",
    "https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html"
  ],
  "assistedBy": null
}
```
