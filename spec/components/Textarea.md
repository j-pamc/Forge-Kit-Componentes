# Spec: Textarea

- Tier: A (Core) · configKey: `components.defaults.Textarea`
- Spec source: WHATWG HTML (`textarea`)
- Status: approved for implementation (2026-11-07) · **deprecated in favour of `Input` (2026-11-27)**
- Contract: `packages/react/src/Textarea/component.json`

## 1. Purpose

Multi-line text with label, hint, error, counter, and auto-growth. `Textarea` is now a thin `@deprecated` wrapper around `<Input multiline />`: it keeps the `fkc-textarea` class on the root for styling compatibility and forwards the ref to the `<textarea>` inside the Input frame.

## 2. Props

`value` / `defaultValue` / `onChange(value)` · `rows` (default 3) · `autoResize` (default `false`) · `maxRows` (default 12) · `showCount` / `maxLength` · `resize` (default `false`) · `label`, `hint`, `error`, `required`, `disabled`, `readOnly`, `name`, `placeholder` · `size` (default `md`) · `texts.count`.

## 3. Behavior

1. **autoResize:** after each change, height = `min(scrollHeight, maxRows * lineHeight)`; when `maxRows` is reached, `overflow-y: auto`.
2. **Counter:** shows `n/max`; with maxLength, `data-fkc-count` and a state transition (at the limit, `data-fkc-state="warning"`).
3. Error/aria: identical to Input (`aria-invalid`, `aria-describedby`, `data-fkc-invalid`).
4. A caller `aria-describedby` is kept next to the generated ids; a read-only field carries `data-fkc-readonly` and a sunken background.

## 4. A11y

- Accessible name via label; the counter is never the only path (DOM maxLength).
- Target and contrast as in Input.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://html.spec.whatwg.org/multipage/form-elements.html#the-textarea-element"],
  "assistedBy": null
}
```
