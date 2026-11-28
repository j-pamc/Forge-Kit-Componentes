# Spec: Stepper

- Tier: A (Núcleo) · configKey: `components.defaults.Stepper`
- Spec source: WAI-ARIA `aria-current="step"`; APG wizard and step indicator pattern
- Status: approved for implementation (2026-11-13)
- Contract: `packages/react/src/Stepper/component.json`

## 1. Purpose

Shows progress through an ordered process, horizontally or vertically (the common name for a wizard header or step indicator).

## 2. Props

`steps: Array<{ id: string; label: string; description?: string; optional?: boolean; error?: boolean }>` (required) · `current?: string` (controlled) · `defaultCurrent?: string` · `onChange?: (id: string) => void` · `orientation?: 'horizontal' | 'vertical'` (horizontal) · `clickable?: boolean` (false: completed and current steps can be activated) · `size?: 'sm' | 'md' | 'lg'` (md) · `label?: string` (accessible name of the list) · `texts?: { label?, optional?, error?, completed? }`.

## 3. Behaviour (testable rules)

1. Root is an ordered list (`ol`) inside a `nav` with `aria-label` from `label`; the current step has `aria-current="step"`; each item shows a number or a check for completed steps, the label and optional description; optional steps show an “Optional” text; steps with error show an error mark with text, never colour alone.
2. Steps before the current one are completed and after it are upcoming; `data-fkc-state` on each item is `complete`, `current`, `upcoming` or `error`.
3. When `clickable`, each reachable step is a button: Enter/Space activates it and calls `onChange`; ArrowRight/ArrowDown and ArrowLeft/ArrowUp move focus between reachable steps according to orientation (mirrored under `dir=rtl`).
4. Vertical orientation draws a connector line between items; horizontal orientation wraps or scrolls inside its own container so the page never scrolls sideways (`min-inline-size: 0`).
5. `orientation` sets `data-fkc-orientation`; `aria-orientation` semantics are not used on the list.
6. An uncontrolled Stepper whose steps arrive after mount, or whose current step was removed, falls back to the first step.

## 4. A11y

The list is a named navigation landmark. The current step is exposed with `aria-current="step"`. State is never conveyed by colour alone: completed steps carry a hidden “Completed” text, optional steps a visible “Optional” text and error steps a visible “Error” text next to the mark. When clickable, only reachable steps are focusable buttons with a roving tab stop and arrow-key focus movement; Enter and Space activate the step.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
