# Spec: Divider and Spacer

- Tier: A (Núcleo) · configKey: `components.defaults.Divider`
- Spec source: ARIA `role="separator"` semantics; file 05 A38
- Status: approved for implementation (2026-11-08)
- Contracts: `packages/react/src/Divider/component.json`, `packages/react/src/Spacer/component.json`

## 1. Purpose

- **Divider:** separates content, optionally with a centred/start/end label.
- **Spacer:** empty flex room (`size` sm/md/lg) — the layout counterpart of Divider.

## 2. Structure DOM

```html
<div class="fkc-divider" role="separator" aria-orientation="horizontal" data-fkc-variant="dashed">
  <span class="fkc-divider__label">or</span>   <!-- optional -->
</div>
<div class="fkc-spacer" data-fkc-size="md" />
```

Parts: Divider `root`, `label` · Spacer `root`.
Attributes: Divider `data-fkc-variant`, `data-fkc-orientation`, `data-fkc-spacing` · Spacer `data-fkc-size`.

## 3. Props

**Divider:** `orientation?: 'horizontal' | 'vertical'` (horizontal), `variant?: 'solid' | 'dashed' | 'dotted'` (solid), `label?: string`, `labelPosition?: 'start' | 'center' | 'end'` (center), `spacing?: 'none' | 'sm' | 'md'` (md), `className?: string`.
**Spacer:** `size?: 'sm' | 'md' | 'lg'` (md).

## 4. Behaviour (testable rules)

1. `role="separator"` with `aria-orientation` matching `orientation`; when a label exists the separator is `aria-hidden`-free but the label text provides context (no name required for separators).
2. Label rendering: `<span class="fkc-divider__label">` only when `label` is set. The rule is drawn by the root's `::before` and `::after` line segments, so a label interrupts the line; without a label the second segment is omitted and the rule is continuous. `labelPosition` maps to the inline axis through `justify-content` on horizontal dividers (start/center/end); a vertical divider keeps its label centred so it never jumps to the block start.
3. Vertical divider keeps a minimum block size (`--fkc-divider-min-h`), draws its line with `border-inline-start` on the root and omits the horizontal segments; logical properties are used throughout.
4. `spacing` maps to block margins on horizontal dividers and to inline margins on vertical dividers via `--fkc-divider-space` (none = 0).
5. Spacer renders an empty element whose size comes from `data-fkc-size` tokens (`--fkc-spacer-*`); participates in flex as `flex-grow`.
6. A long label shrinks and wraps (`min-inline-size: 0` with `overflow-wrap: anywhere`) instead of widening the container.
7. The rule thickness comes from `--fkc-divider-thickness`, which defaults to `--fkc-stroke-1`; no literal size is used.
8. In forced-colors mode the rule keeps a visible system colour (`CanvasText`).

## 5. A11y

- Separators are decorative: `role="separator"` is enough (no focus, not focusable); labels are plain text.
- Never conveys information by itself (it separates, it doesn't describe).

## 6. Required tests

Separator role + orientation both ways; variant/spacing attributes; label present/absent and position classes; vertical min-height token applied (via class hooks); rule segments, spacing axis, line thickness token, label overflow and the forced-colors rule read from the CSS source; Spacer size attribute and empty render; dev: none (no failure paths).

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/TR/wai-aria-1.2/#separator"],
  "assistedBy": null
}
```
