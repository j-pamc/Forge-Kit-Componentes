# Spec: TimePicker

- Tier: B (Formulários) · configKey: `components.defaults.TimePicker`
- Spec source: WAI-ARIA `spinbutton` role; APG Spinbutton pattern
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/TimePicker/component.json`

## 1. Purpose

A time field made of typeable segments (hours, minutes, optional seconds and AM/PM), with the same segment pattern as DatePicker, plus a listbox-column popup for choosing a time with the pointer or the keyboard.

## 2. Props

`value?: string | null` (HH:mm or HH:mm:ss) · `defaultValue?: string | null` · `onChange?: (value: string | null) => void` · `label?: string` · `hint?: string` · `error?: boolean | string` · `errorMessage?: string` · `disabled?: boolean` · `required?: boolean` · `name?: string` · `format?: '24h' | '12h'` (24h) · `seconds?: boolean` (false) · `step?: number` (1) · `min?: string` · `max?: string` · `size?: 'sm' | 'md' | 'lg'` (md) · `fullWidth?: boolean` (false) · `readOnly?: boolean` (false) · `clearable?: boolean` (true) · `texts?: { group?, hours?, minutes?, seconds?, period?, am?, pm?, placeholderHours?, placeholderMinutes?, placeholderSeconds?, placeholderPeriod?, clear?, open?, now? }`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| fullWidth | boolean | false | Fills the inline size of the container (`data-fkc-full` on the root lifts the field max width) |
| readOnly | boolean | false | Value can be read, focused and copied; no change handler runs; `aria-readonly` on the group and segments, `data-fkc-readonly` on the root |

## 3. Behaviour

1. Renders `role="group"` with one spin-like segment per part (hours, minutes, optional seconds, optional period). Each segment is focusable, has an accessible name and exposes `aria-valuenow`, `aria-valuemin` and `aria-valuemax`.
2. Typing digits fills a segment and advances to the next one after the maximum digits. ArrowUp and ArrowDown change by 1 (minutes by `step`) and wrap around. Left and Right move between segments (mirrored in RTL). Backspace clears a segment.
3. `onChange` receives a normalised `HH:mm` (or `HH:mm:ss`) when every segment is filled and the time is within `min` and `max`; it **does not fire while the value is incomplete** (T1219 — no `null` on every keystroke). A complete value outside bounds emits `null`; an explicit clear (Backspace/clear button) emits `null`.
4. `clearable` (default true) shows a clear button with any content; clearing empties every segment, emits `null` and keeps focus in the field. The button is disabled with the field.
5. A hidden input with `name` carries the value for forms.
6. `format="12h"` shows an AM/PM segment but the value stays 24-hour.
7. A disabled picker does not submit its value.
8. **Popup:** a clock button (`timePicker.open`) opens a Popover dialog with one scrollable listbox per part (hours, minutes, optional seconds, AM/PM), like the DatePicker popup. `Alt+ArrowDown` opens it from the field. Clicking an option chooses that part and keeps the popup open; the segment field updates immediately (one source of truth).
9. **Popup keyboard:** ArrowUp/ArrowDown/Home/End move within the focused column (skipping disabled items), Tab moves between columns (each column has one roving tab stop), Enter confirms and closes, Escape cancels (restores the value from when the popup opened) and returns focus to the field. The selected item is scrolled to the centre of its column.
10. **Popup options:** the minutes column uses `step` (for example 5 or 15); `min`/`max` disable any item whose complete time would fall outside the bounds; a `timePicker.now` button selects the current time, rounded down to the minute step.
11. **Sync:** typing in the segments still works when the popup is closed; reopening reflects the segments. A disabled or read-only picker has a disabled, non-opening clock button.

## 4. A11y

The group is named by `label` or the `timePicker.group` text. Every segment is a `spinbutton` with an accessible name from the message registry and value attributes. The popup is a dialog named by the field label (`timePicker.group` when absent) containing labelled listboxes; options expose `aria-selected` and `aria-disabled`, and disabled items are skipped by the arrow keys. Invalid and disabled states are exposed through `aria-invalid`, `aria-disabled` and the group's data attributes. Hint and error text are linked with `aria-describedby`.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/"],
  "assistedBy": null
}
```
