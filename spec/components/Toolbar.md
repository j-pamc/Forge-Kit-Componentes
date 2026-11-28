# Spec: Toolbar

- Tier: A (Core) · configKey: `components.defaults.Toolbar`
- Spec source: W3C ARIA APG toolbar pattern; WAI-ARIA `aria-orientation`
- Status: approved for implementation (2026-11-14)
- Machine contract: `packages/react/src/Toolbar/component.json`

## 1. Purpose

A row or column of related controls that behaves as one tab stop and moves focus with the arrow keys.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| label | string | — | **Required**: accessible name of the toolbar |
| orientation | horizontal \| vertical | horizontal | Layout direction and the arrow-key axis |
| children | node | — | Focusable controls, usually buttons |
| size | sm \| md \| lg | md | Gap and padding token |
| className | string | — | Extra class names on the root |

## 3. Behaviour (testable rules)

1. The root has `role="toolbar"`, `aria-label` from `label` and `aria-orientation`; the roving-focus primitive keeps exactly one descendant control in the tab order, so Tab enters and leaves the toolbar.
2. ArrowRight/ArrowLeft (horizontal) or ArrowDown/ArrowUp (vertical) move focus to the next and previous enabled control; arrows are mirrored under `dir="rtl"`; Home/End go to the first and last enabled control.
3. Disabled controls are skipped and focus wraps only as the roving primitive loops by default.
4. The root wraps its children and scrolls inside its own container, so the page never scrolls sideways.
5. A vertical toolbar scrolls on the block axis (`overflow-y: auto`), not the inline one.

## 4. A11y

- `role="toolbar"` with a required accessible name groups the controls for assistive technology.
- `aria-orientation` tells assistive technology which arrow keys move focus.
- Roving tabindex keeps one tab stop, and the child controls keep their own names and states.
- Disabled controls stay announced as disabled and are skipped by the arrow keys.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/",
    "https://www.w3.org/TR/wai-aria-1.2/#toolbar"
  ],
  "assistedBy": null
}
```
