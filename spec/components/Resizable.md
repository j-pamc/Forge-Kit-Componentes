# Spec: Resizable

- Tier: A (Núcleo) · configKey: `components.defaults.Resizable`
- Spec source: W3C ARIA APG Window Splitter — no third-party code
- Status: approved for implementation (2026-11-10)
- Contract: `packages/react/src/Resizable/component.json`
- Composes: no primitive; pointer events are local (DragSession remains T5.10)

## 1. Purpose

Two panes with a keyboard- and pointer-resizable separator. The splitter follows the APG Window Splitter pattern: a focusable `separator` with value semantics, arrow/Home/End support and a visible focus style. It can keep the last size in local storage until the versioned persistence driver (T3.4) lands.

## 2. Structure DOM

```html
<div class="fkc-resizable" data-orientation="horizontal">
  <div class="fkc-resizable__start" style="--fkc-resizable-size: 40%">…</div>
  <div
    class="fkc-resizable__handle"
    role="separator"
    tabindex="0"
    aria-orientation="vertical"
    aria-valuemin="10"
    aria-valuemax="90"
    aria-valuenow="40"
    aria-label="Resize panels"
  ></div>
  <div class="fkc-resizable__end">…</div>
</div>
```

Parts: `root`, `start`, `handle`, `end`.
Attributes: `data-orientation`, `aria-orientation`, `aria-valuenow/min/max`.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| start | ReactNode | — | first pane (left/top) |
| end | ReactNode | — | second pane |
| orientation | `'horizontal' \| 'vertical'` | `'horizontal'` | horizontal = side-by-side panes |
| value / defaultValue | number (0–100) | 50 | controlled/uncontrolled start pane percentage |
| onChange | `(value: number) => void` | — | clamped percentage; never the event |
| size / defaultSize / onSizeChange (deprecated) | number / `(size: number) => void` | — | deprecated aliases: use `value` / `defaultValue` / `onChange`; the new names win when both are passed, and both callbacks are called |
| min / max | number | 10 / 90 | clamp range |
| step | number | 2 | arrow-key step |
| persist | string | — | localStorage key for uncontrolled size |
| responsiveCollapse | boolean | true | at 40rem or less the panes stack and the separator is hidden (`data-fkc-responsive`) |
| disabled | boolean | false | no drag/keys, separator not focusable |
| separatorLabel | string | context `resizable.separator` | separator name |
| className | string | — | root |

## 4. Behaviour (testable rules)

1. **Clamp:** the percentage is clamped to `min…max`; invalid/NaN falls back to `defaultValue`; `min > max` is normalised.
2. **Controlled/uncontrolled:** `value` wins (over the deprecated `size`); `onChange` reports every requested value but never mutates it.
3. **Keyboard:** focus on the separator; ArrowRight/ArrowUp increase by `step`, ArrowLeft/ArrowDown decrease; Home = min, End = max; RTL swaps only the horizontal arrows.
4. **Pointer:** `pointerdown` captures the pointer on the handle, `pointermove` maps the pointer position over the root to a percentage, and `pointerup`/`pointercancel` releases. A double click resets to `defaultValue`.
5. **ARIA:** the handle is a focusable `separator` with `aria-orientation` (vertical handle for a horizontal split), `aria-valuemin/max/now` and an accessible name; `disabled` removes it from the tab order and marks `aria-disabled`.
6. **Persistence:** with `persist` and uncontrolled state, a stored clamped number initialises the size and successful changes write it; corrupt or missing data falls back to `defaultValue`. Controlled mode never writes.
7. **Layout:** panes use `min-inline-size/block-size: 0`, scroll internally and are focusable so keyboard users can scroll their content; logical properties keep RTL correct.
8. While the handle is pressed the root carries `data-fkc-dragging`; in right-to-left a drag grows the start pane from the right edge.

## 5. A11y

- The separator is the only tab stop and has a visible focus ring.
- Value changes are exposed through `aria-valuenow`; the handle name comes from `resizable.separator`.
- Arrow keys are the keyboard equivalent of dragging (WCAG 2.1.1); double click is optional and never the only path.
- `aria-orientation` describes the separator itself, not the pane flow.

## 6. Required tests

ARIA separator values/name/orientation; horizontal arrows + Home/End and clamping; vertical arrows; RTL horizontal swap; controlled size and callback; persist read/write/corrupt; disabled handle; double-click reset.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-10",
  "declaration": "No third-party source code consulted or copied; implemented from the APG Window Splitter pattern and native pointer events.",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/"
  ],
  "assistedBy": null
}
```
