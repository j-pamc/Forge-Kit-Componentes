# Spec: Collapse

- Tier: A (Núcleo) · configKey: `components.defaults.Collapse`
- Spec source: WAI-ARIA `region`; WCAG 2.1.1 (keyboard) and 2.3.3 (animation from interactions)
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/Collapse/component.json`

## 1. Purpose

Shows and hides a block of content with a trigger, animated by block-size and respecting reduced motion.

## 2. Structure DOM

```html
<div class="fkc-collapse" data-fkc-open>
  <button type="button" class="fkc-collapse__trigger" aria-expanded="true" aria-controls="…-region">
    <span class="fkc-collapse__label">More details</span>
    <span class="fkc-collapse__icon" aria-hidden="true">…</span>
  </button>
  <div class="fkc-collapse__region" id="…-region" role="region" aria-labelledby="…-trigger">
    <div class="fkc-collapse__content">Extra information appears here.</div>
  </div>
</div>
```

Parts: `root`, `trigger`, `label`, `icon`, `region`, `content`. Attributes: `data-fkc-open`, `data-fkc-disabled`.

## 3. Props

`trigger: ReactNode` (required; visible label of the toggle button) · `open?: boolean` · `defaultOpen?: boolean` (false) · `onOpenChange?: (open: boolean) => void` · `children?: ReactNode` · `keepMounted?: boolean` (true) · `disabled?: boolean` (false).

## 4. Behaviour (testable rules)

1. Renders a native button with `aria-expanded` and `aria-controls` pointing at the region; the region has `role="region"`, is labelled by the button and carries the `hidden` attribute while closed. With `keepMounted={false}` the content is not rendered while closed from the first render; after an open state it stays mounted until the closing transition ends and then leaves the DOM (at once under reduced motion).
2. Enter and Space toggle through the native button; each activation calls `onOpenChange` with the next state. Controlled (`open`) and uncontrolled (`defaultOpen`) modes both work.
3. Opening and closing animate `block-size` with the component duration token (`--fkc-collapse-duration`, from `--fkc-duration-normal`); under `prefers-reduced-motion` the global tokens collapse, so there is no animation. Where `interpolate-size` is unsupported, the region animates its grid row instead, so the same duration still opens and closes it.
4. `disabled` disables the button, adds `data-fkc-disabled` and never reports a state change.
5. When the component closes while focus is inside the content, focus moves to the trigger before the content is removed.
6. A long unbroken trigger label wraps inside the button; the region clips overflow while it animates, falling back to `overflow: hidden` where `clip` is unsupported.
7. In forced colours the trigger keeps its border and focus ring; when printing, a closed region uses the user agent `display: none` again.
8. Caller props are spread after the state attributes, so a caller can override `data-fkc-open` or `data-fkc-disabled`.

## 5. A11y

The trigger is a real button, so Enter and Space work without custom key handlers, and `aria-expanded`/`aria-controls` expose the relationship with the region. The region is named by the button that controls it. Closed content leaves the accessibility tree (`hidden` plus `visibility`), focus returns to the trigger when the content closes, and motion is removed when the user asks for reduced motion.

## 6. Required tests

Button and region wiring (`aria-expanded`, `aria-controls`, `aria-labelledby`, `hidden`); `keepMounted={false}` content omission while closed and its removal at the end of the closing transition; focus returning to the trigger; uncontrolled toggling and `onOpenChange`; controlled state with parent re-render; block-size duration token (and its global reduced-motion collapse); disabled button without state changes; caller overrides of the state data attributes; label wrapping, overflow fallback, grid-row fallback, forced colours and print rules.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/",
    "https://www.w3.org/TR/WCAG22/"
  ],
  "assistedBy": null
}
```
